# The test harness for Python exercises. It runs inside Pyodide in a Web Worker (see runPython.js).
# Plain Python on purpose, so it can also be tested with normal CPython.
#
# Tests are plain `assert` statements, like pytest. A failing `assert a == b` reports both values.
# `pytest.raises(...)` and `pytest.approx(...)` work without installing pytest.
#
# Every run and every test gets a fresh namespace, so one test can't change another.
import ast
import builtins
import contextlib
import importlib
import io
import json
import math
import operator
import sys
import types

CODE_FILE = "<your code>"
TEST_FILE = "<test>"


def _no_input(*args, **kwargs):
    raise RuntimeError("input() doesn't work here. Put the values in your code instead.")


# ---- a tiny stand-in for pytest ------------------------------------------------------------

class _Raises:
    def __init__(self, expected, match=None):
        self.expected = expected
        self.match = match
        self.value = None

    def __enter__(self):
        return self

    def __exit__(self, kind, value, tb):
        name = getattr(self.expected, "__name__", str(self.expected))
        if kind is None:
            raise AssertionError(f"Expected {name} to be raised, but nothing was raised")
        if not issubclass(kind, self.expected):
            return False  # a different error: let it through
        if self.match is not None:
            import re
            if not re.search(self.match, str(value)):
                raise AssertionError(f"{name} was raised, but its message {str(value)!r} doesn't match {self.match!r}")
        self.value = value
        return True  # swallow the expected error


class _Approx:
    def __init__(self, expected, rel=1e-6, abs=1e-12):
        self.expected, self.rel, self.abs = expected, rel, abs

    def _close(self, a, b):
        return math.isclose(a, b, rel_tol=self.rel, abs_tol=self.abs)

    def __eq__(self, other):
        e = self.expected
        if isinstance(e, (list, tuple)):
            return isinstance(other, (list, tuple)) and len(e) == len(other) and all(self._close(a, b) for a, b in zip(other, e))
        if isinstance(e, dict):
            return isinstance(other, dict) and e.keys() == other.keys() and all(self._close(other[k], e[k]) for k in e)
        try:
            return self._close(other, e)
        except TypeError:
            return False

    def __repr__(self):
        return f"approx({self.expected!r})"


pytest = types.ModuleType("pytest")
pytest.raises = _Raises
pytest.approx = _Approx
sys.modules.setdefault("pytest", pytest)


# ---- assert rewriting, so failures show the values ---------------------------------------

_OPS = {
    ast.Eq: (operator.eq, "=="), ast.NotEq: (operator.ne, "!="),
    ast.Lt: (operator.lt, "<"), ast.LtE: (operator.le, "<="),
    ast.Gt: (operator.gt, ">"), ast.GtE: (operator.ge, ">="),
    ast.Is: (operator.is_, "is"), ast.IsNot: (operator.is_not, "is not"),
    ast.In: (lambda a, b: a in b, "in"), ast.NotIn: (lambda a, b: a not in b, "not in"),
}


def _short(value, limit=200):
    text = repr(value)
    return text if len(text) <= limit else text[: limit - 3] + "..."


def _check(left, right, op_name, source):
    fn, symbol = _OPS[getattr(ast, op_name)]
    if not fn(left, right):
        raise AssertionError(f"assert {_short(left)} {symbol} {_short(right)}\n  (from: assert {source})")


class _RewriteAsserts(ast.NodeTransformer):
    def visit_Assert(self, node):
        if node.msg is not None:
            return node
        test = node.test
        if isinstance(test, ast.Compare) and len(test.ops) == 1 and type(test.ops[0]) in _OPS:
            call = ast.Call(
                func=ast.Name("__check", ast.Load()),
                args=[test.left, test.comparators[0], ast.Constant(type(test.ops[0]).__name__), ast.Constant(ast.unparse(test))],
                keywords=[],
            )
            return ast.copy_location(ast.Expr(call), node)
        node.msg = ast.Constant(f"assert {ast.unparse(test)}")
        return node


def _compile_test(source):
    tree = _RewriteAsserts().visit(ast.parse(source, TEST_FILE))
    return compile(ast.fix_missing_locations(tree), TEST_FILE, "exec")


# ---- running -----------------------------------------------------------------------------

def _namespace():
    return {"__name__": "__main__", "__builtins__": builtins, "input": _no_input, "pytest": pytest, "__check": _check}


def _describe(error):
    """One readable line: the error, and the line in your code (or the test) where it happened."""
    if isinstance(error, SyntaxError):
        where = "your code" if error.filename == CODE_FILE else "the test"
        return f"SyntaxError: {error.msg} (line {error.lineno} of {where})"
    tb = error.__traceback__
    line = None
    while tb is not None:
        if tb.tb_frame.f_code.co_filename in (CODE_FILE, TEST_FILE):
            line = (tb.tb_frame.f_code.co_filename, tb.tb_lineno)
        tb = tb.tb_next
    text = f"{type(error).__name__}: {error}" if str(error) else type(error).__name__
    if isinstance(error, RuntimeError) and "stack switch" in str(error):
        # Pyodide's message when the browser can't pause Python for asyncio (no JSPI support).
        text = "RuntimeError: this browser can't run asyncio code here. Use a current Chrome or Edge, or run it on your machine"
    if isinstance(error, AssertionError):
        return str(error) or "assert failed"
    if line:
        text += f" (line {line[1]} of {'your code' if line[0] == CODE_FILE else 'the test'})"
    return text


def run_code(code):
    """Runs your code once and returns what it printed, as JSON."""
    out, err = io.StringIO(), io.StringIO()
    error = None
    try:
        compiled = compile(code, CODE_FILE, "exec")
        with contextlib.redirect_stdout(out), contextlib.redirect_stderr(err):
            exec(compiled, _namespace())
    except BaseException as e:  # SystemExit and KeyboardInterrupt too: never crash the worker
        error = _describe(e)
    logs = [{"level": "log", "text": line} for line in out.getvalue().splitlines()]
    logs += [{"level": "error", "text": line} for line in err.getvalue().splitlines()]
    return json.dumps({"logs": logs, "error": error})


def run_test(code, test_code, name):
    """Runs your code, then one test, in a fresh namespace. Printing is ignored here."""
    try:
        ns = _namespace()
        with contextlib.redirect_stdout(io.StringIO()), contextlib.redirect_stderr(io.StringIO()):
            exec(compile(code, CODE_FILE, "exec"), ns)
            exec(_compile_test(test_code), ns)
        return json.dumps({"name": name, "passed": True})
    except BaseException as e:
        return json.dumps({"name": name, "passed": False, "message": _describe(e)})


def missing_imports(source):
    """Top-level module names the code imports that aren't loaded yet (for example numpy)."""
    try:
        tree = ast.parse(source)
    except SyntaxError:
        return json.dumps([])
    names = set()
    for node in ast.walk(tree):
        if isinstance(node, ast.Import):
            names.update(alias.name.split(".")[0] for alias in node.names)
        elif isinstance(node, ast.ImportFrom) and node.module and node.level == 0:
            names.add(node.module.split(".")[0])
    return json.dumps(sorted(n for n in names if n not in sys.modules))


def warm_imports(source, names):
    """Import the freshly downloaded packages once, before the 5-second limit counts (scikit-learn needs longer)."""
    wanted = set(json.loads(names)) - sys.stdlib_module_names
    for node in ast.walk(ast.parse(source)):
        if isinstance(node, ast.Import):
            modules = [alias.name for alias in node.names]
        elif isinstance(node, ast.ImportFrom) and node.module and node.level == 0:
            modules = [node.module]
        else:
            continue
        for module in modules:
            if module.split(".")[0] in wanted:
                try:
                    importlib.import_module(module)
                except Exception:
                    pass  # the learner's own run shows the error in the right place

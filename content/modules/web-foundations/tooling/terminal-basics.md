# Terminal basics

The **terminal** is a window where you control your computer by typing commands instead of clicking.
Every developer tool you will use this month (Git, npm, Node, MongoDB) is started from a terminal,
so it pays to get comfortable with it on Day 1.

The program that reads your commands is called the **shell**. On this course we use **bash**:

- **Windows:** open **Git Bash** (installed together with Git). PowerShell works too, but some commands differ.
- **macOS / Linux:** open **Terminal**.


## Mental model

Think of the terminal as a very literal assistant who is always **standing in one folder**.
Every command you give is carried out *from where it is standing* (that's `pwd`), unless you give a full address.
Your files form a **tree** of folders inside folders; `cd` walks along the branches.

## The prompt

When the terminal is ready it shows a **prompt**, something like:

```bash
asha@laptop MINGW64 ~/projects
$
```

`~/projects` is the folder you are "standing in" right now, called the **current directory**.
`~` is short for your **home folder** (on Windows, Git Bash shows it as `/c/Users/<you>`).
You type after the `$` and press **Enter**.

## Moving around

| Command | What it does |
|---|---|
| `pwd` | **p**rint **w**orking **d**irectory: where am I? |
| `ls` | list files in the current folder |
| `ls -la` | list everything, including hidden files (names starting with `.`), with details |
| `cd projects` | **c**hange **d**irectory into `projects` |
| `cd ..` | go up one level, to the parent folder |
| `cd ~` or just `cd` | go to your home folder |
| `cd -` | go back to the previous folder |

## Creating, reading and changing files

| Command | What it does |
|---|---|
| `mkdir site` | make a folder |
| `mkdir -p site/css/fonts` | make nested folders in one go |
| `touch index.html` | create an empty file |
| `echo "hello" > notes.txt` | write text into a file (**replaces** what was there) |
| `echo "more" >> notes.txt` | **append** a line to the end of a file |
| `cat notes.txt` | print a file's contents |
| `cp a.txt b.txt` | copy a file |
| `mv a.txt docs/a.txt` | move a file (also used to **rename**: `mv old.txt new.txt`) |
| `rm notes.txt` | delete a file |
| `rm -r old-folder` | delete a folder and everything in it |
| `clear` | clear the screen |

**Careful:** `rm` does not use the Recycle Bin. Deleted files are gone. Double-check before pressing Enter.

## Absolute and relative paths

A **path** says where a file lives.

- An **absolute path** starts from the very top (`/`) or from home (`~`) and works from anywhere:
  `/c/Users/asha/projects/site/index.html` or `~/projects/site/index.html`
- A **relative path** starts from where you are now:
  if you are in `~/projects`, then `site/index.html` points to the same file.

Two special names: `.` means "this folder" and `..` means "the parent folder".
So `cd ../..` goes up two levels, and `code .` opens the current folder in VS Code.

## Time savers

- **Tab** completes file and folder names. Type `cd pro` then press Tab.
- **Up arrow** brings back previous commands.
- **Ctrl+C** stops a running command (for example a server).
- Names with spaces need quotes: `cd "My Projects"`. Better: avoid spaces in folder names.
- `&&` runs the next command only if the first one worked: `mkdir site && cd site`.

## Common mistakes

- **Running a command in the wrong folder.** `npm install` in your home folder creates files there. Run `pwd` before anything important.
- **Using `>` when you meant `>>`.** `>` replaces the whole file. Use `>>` to add a line.
- **`rm -r` with a typo.** There is no undo. Read the command twice; run `ls` on the target first.
- **Spaces in names without quotes.** `cd My Projects` fails with *No such file or directory*. Quote it, or avoid spaces.
- **Copying the `$` from tutorials.** The `$` is the prompt, not part of the command.
- **Mixing shells.** `ls -la` works in Git Bash but not in old `cmd.exe`. Use Git Bash for this course.

## Interview questions

**1. What is the difference between an absolute and a relative path?**
An absolute path starts from the root (`/` or `~`) and works from anywhere. A relative path starts from the current directory, so it only works from the right place.

**2. What do `.` and `..` mean?**
`.` is the current directory and `..` is its parent.

**3. What is the difference between `>` and `>>`?**
`>` overwrites the file with the output; `>>` appends the output to the end.

**4. How do you stop a command that is still running?**
Press **Ctrl+C**. It sends an interrupt signal to the running process.

**5. What is the difference between a terminal and a shell?**
The terminal is the window that shows text. The shell (bash, zsh, PowerShell) is the program inside it that reads and runs your commands.

## Key points

- `pwd` = where am I, `ls` = what's here, `cd` = go somewhere.
- `>` overwrites a file, `>>` appends to it.
- Absolute paths work from anywhere; relative paths depend on your current folder.
- `rm` deletes permanently.
- Use Tab and the up arrow constantly. Nobody types full paths by hand.

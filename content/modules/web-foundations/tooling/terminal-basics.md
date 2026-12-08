# Terminal basics

The **terminal** is a window where you control your computer by typing commands instead of clicking.
Every developer tool you will use this month (Git, npm, Node, MongoDB) is started from a terminal,
so it pays to get comfortable with it on Day 1.

The program that reads your commands is called the **shell**. This lesson shows three side by side:

| Shell | Where you find it |
|---|---|
| **bash** (zsh on a Mac is almost the same) | **Terminal** on macOS and Linux; **Git Bash** on Windows (installed with Git) |
| **CMD** (Command Prompt) | Windows only. Search for `cmd` |
| **PowerShell** | Windows. Version 5.1 is built in; version 7 is a separate install |

Pick **one** to practise with (bash is the course default), and learn to recognise the other two.
Local Labs have a **Bash | PowerShell | CMD** switch that shows the commands for your shell.

## Mental model

Think of the terminal as a very literal assistant who is always **standing in one folder**.
Every command you give is carried out *from where it is standing*, unless you give a full address.
Your files form a **tree** of folders inside folders; `cd` walks along the branches.

## The prompt

When the shell is ready it shows a **prompt**. You type after it and press **Enter**.

```text
asha@laptop MINGW64 ~/projects          <- Git Bash
$

C:\Users\asha\projects>                 <- CMD

PS C:\Users\asha\projects>              <- PowerShell
```

The folder shown is the **current directory**. `~` is short for your **home folder** in bash and PowerShell.
CMD uses `%USERPROFILE%` instead.

## Moving around

| Task | bash | CMD | PowerShell |
|---|---|---|---|
| Where am I? | `pwd` | `cd` | `pwd` (`Get-Location`) |
| Go into a folder | `cd projects` | `cd projects` | `cd projects` |
| Up one level | `cd ..` | `cd ..` | `cd ..` |
| Go home | `cd ~` or `cd` | `cd /d %USERPROFILE%` | `cd ~` |
| Back to the previous folder | `cd -` | no command; use `pushd`/`popd` | `cd -` (**PowerShell 7 only**) |
| Remember here, go there | `pushd site` | `pushd site` | `pushd site` (`Push-Location`) |
| ...and come back | `popd` | `popd` | `popd` (`Pop-Location`) |
| List files | `ls` | `dir` | `ls` or `dir` (`Get-ChildItem`) |
| Include hidden files | `ls -la` | `dir /a` | `ls -Force` |

**`cd -` in Windows PowerShell 5.1** fails with *Cannot find path '...\-'*. Use `pushd` before you leave a folder
and `popd` to return:

```powershell
pushd C:\Windows     # go there, remembering where you were
popd                 # come back
```

In CMD, `cd` alone **prints** the folder, and `cd /d D:\work` is needed to change drive and folder together.

## Creating and reading files

| Task | bash | CMD | PowerShell |
|---|---|---|---|
| Make a folder | `mkdir site` | `mkdir site` | `mkdir site` |
| Make nested folders | `mkdir -p site/css` | `mkdir site\css` | `mkdir -Force site/css` |
| Create an empty file | `touch a.txt` | `type nul >> a.txt` | `New-Item a.txt` |
| Write text (replaces) | `echo "hi" > a.txt` | `(echo hi)> a.txt` | `Set-Content a.txt "hi"` |
| Append a line | `echo "more" >> a.txt` | `(echo more)>> a.txt` | `Add-Content a.txt "more"` |
| Print a file | `cat a.txt` | `type a.txt` | `Get-Content a.txt` (`cat`) |
| First 5 lines | `head -n 5 a.txt` | no command; `more a.txt` pages through it | `Get-Content a.txt -TotalCount 5` |
| Last 5 lines | `tail -n 5 a.txt` | no command | `Get-Content a.txt -Tail 5` |

In PowerShell 5.1, `echo "hi" > a.txt` writes a **UTF-16** file, which breaks some tools (a `.env` or
`.gitignore`, for example). Use `Set-Content` and `Add-Content`.

## Copying, moving and deleting

| Task | bash | CMD | PowerShell |
|---|---|---|---|
| Copy a file | `cp a.txt b.txt` | `copy a.txt b.txt` | `Copy-Item a.txt b.txt` (`cp`) |
| Move a file | `mv a.txt docs/` | `move a.txt docs\` | `Move-Item a.txt docs/` (`mv`) |
| Rename | `mv old.txt new.txt` | `ren old.txt new.txt` | `Rename-Item old.txt new.txt` |
| Delete a file | `rm a.txt` | `del a.txt` | `Remove-Item a.txt` (`rm`) |
| Delete a folder and contents | `rm -r old` | `rmdir /s /q old` | `Remove-Item -Recurse -Force old` |
| Clear the screen | `clear` | `cls` | `cls` or `clear` (`Clear-Host`) |

**Careful:** none of these use the Recycle Bin. Deleted files are gone. Look first, then delete.
`rm -rf` is **bash**; PowerShell's `rm` is only a short name for `Remove-Item` and rejects `-rf`.

## Searching

| Task | bash | CMD | PowerShell |
|---|---|---|---|
| Find text in a file | `grep -n "TODO" app.js` | `findstr /n "TODO" app.js` | `Select-String "TODO" app.js` |
| Find text in all files | `grep -rn "TODO" .` | `findstr /s /n "TODO" *.*` | `ls -Recurse -File \| Select-String "TODO"` |
| Find files by name | `find . -name "*.js"` | `dir /s /b *.js` | `ls -Recurse -Filter *.js` |
| Where is a program? | `which node` | `where node` | `Get-Command node` |

In PowerShell, `where` means `Where-Object`, so type `where.exe node` if you want the CMD-style command.

## Environment variables

Programs read settings such as `PORT` from **environment variables**.

| Task | bash | CMD | PowerShell |
|---|---|---|---|
| Read one | `echo $HOME` | `echo %USERPROFILE%` | `echo $env:USERPROFILE` |
| List all | `printenv` | `set` | `ls env:` |
| Set for this window | `export PORT=4000` | `set "PORT=4000"` | `$env:PORT = "4000"` |
| Set for one command | `PORT=4000 node app.js` | `set "PORT=4000"` then `node app.js` | `$env:PORT = "4000"; node app.js` |
| Remove | `unset PORT` | `set PORT=` | `Remove-Item env:PORT` |

Only bash can set a variable for **one** command. In CMD and PowerShell it stays set until you remove it
or close the window. In CMD, keep the quotes: `set PORT=4000 && node app.js` stores `"4000 "` with a space.

## Processes, ports and opening files

| Task | bash | CMD | PowerShell |
|---|---|---|---|
| List processes | `ps aux` (in Git Bash: `ps -W`) | `tasklist` | `Get-Process` |
| Stop one by id | `kill 1234` | `taskkill /PID 1234 /F` | `Stop-Process -Id 1234` |
| Who is using port 3000? | `lsof -i :3000` (macOS/Linux) | `netstat -ano \| findstr :3000` | `Get-NetTCPConnection -LocalPort 3000` |
| Open a file or folder | `open .` (macOS), `xdg-open .` (Linux), `start .` (Git Bash) | `start .` | `ii .` (`Invoke-Item`) |
| Fetch a web page | `curl https://example.com` | `curl https://example.com` | `curl.exe https://example.com` |

In **Git Bash**, plain `ps aux` lists only programs started from Git Bash, so a Node server started elsewhere
is missing. `ps -W` includes all Windows processes.

**`curl` vs `curl.exe`:** in Windows PowerShell 5.1, `curl` is an alias for `Invoke-WebRequest`, a different
command with different options. Type `curl.exe` to get real curl. (PowerShell 7 removed the alias.)

## Running one command after another

| Meaning | bash | CMD | PowerShell 5.1 |
|---|---|---|---|
| Run B only if A worked | `A && B` | `A && B` | `A; if ($?) { B }` |
| Run B either way | `A; B` | `A & B` | `A; B` |

`&&` is a **syntax error** in PowerShell 5.1 (PowerShell 7 accepts it). When in doubt, put each command on its
own line and read the result before running the next.

## Paths and separators

- bash uses `/` and one tree starting at `/`: `/c/Users/asha/site` in Git Bash, `/home/asha/site` on Linux.
- Windows uses drive letters and `\`: `C:\Users\asha\site`.
- PowerShell accepts both `/` and `\`. CMD's own commands (`mkdir`, `copy`, `del`) need `\`.
- An **absolute path** starts from the top (`/`, `~` or `C:\`) and works from anywhere.
  A **relative path** starts from where you are now. `.` is this folder and `..` is the parent.

## Quoting

- Put quotes around names with spaces: `cd "My Projects"`.
- **bash:** `"..."` expands variables, `'...'` is taken literally.
- **PowerShell:** same idea, but `"..."` expands `$name` and `$env:NAME`, and the escape character is a backtick, not `\`.
- **CMD:** only double quotes work. Single quotes are ordinary characters, and variables are `%NAME%`.
- Sending JSON with `curl.exe` from PowerShell needs `--%` before the arguments, or the quotes get lost:
  `curl.exe --% -d "{\"a\":1}" http://localhost:3000/echo`

## Pipes: text or objects

`A | B` sends the output of A into B.

- In **bash** and **CMD** a pipe carries **text**, so you search and cut lines: `ps aux | grep node`.
- In **PowerShell** a pipe carries **objects** with named properties, so you filter by property:

```powershell
Get-Process | Where-Object ProcessName -eq node | Select-Object Id, CPU
```

## Git Bash and WSL

- **Git Bash** is bash plus common Unix tools running on Windows. It sees your Windows files (`/c/Users/...`).
  A few things are missing, for example `lsof`.
- **WSL** (Windows Subsystem for Linux) runs a real Linux inside Windows, with its own file system and its own
  Node install. Windows drives appear under `/mnt/c`. Use it if you want Linux behaviour; it is not needed here.

## Time savers

- **Tab** completes file and folder names.
- **Up arrow** brings back previous commands.
- **Ctrl+C** stops a running command (for example a server).

## Common mistakes

- **Running a command in the wrong folder.** `npm install` in your home folder creates files there. Check where you are first.
- **Using `>` when you meant `>>`.** `>` replaces the whole file.
- **Mixing shells.** `ls -la`, `export` and `touch` fail in CMD; `&&` fails in PowerShell 5.1.
- **Copying the prompt from tutorials.** `$`, `>` and `PS C:\>` are not part of the command.
- **`npm` blocked in PowerShell** with *running scripts is disabled*: use `npm.cmd`, or allow local scripts with
  `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`.

## Tested on

The file, folder, search, environment, process and `curl` commands were run on Windows 11 in Git Bash,
CMD and Windows PowerShell 5.1.
**Not run:** `taskkill` on a real process, PowerShell 7 (`cd -`, `&&`), macOS, Linux and WSL (including `open`,
`xdg-open` and `lsof`, which Git Bash does not have), and opening windows with `start` or `ii`.

## Interview questions

**1. What is the difference between an absolute and a relative path?**
An absolute path starts from the root, home or a drive and works from anywhere. A relative path starts from the current directory.

**2. What do `.` and `..` mean?**
`.` is the current directory and `..` is its parent.

**3. What is the difference between `>` and `>>`?**
`>` overwrites the file with the output; `>>` appends to it.

**4. How does a PowerShell pipe differ from a bash pipe?**
bash pipes text between programs; PowerShell passes objects, so the next command can use their properties.

**5. What is the difference between a terminal and a shell?**
The terminal is the window that shows text. The shell (bash, CMD, PowerShell) is the program inside it that runs your commands.

## Predict the output

Each block does the same thing. What does the **last line** print, and which folder are you in?

**bash**

```bash
mkdir -p demo/src
cd demo
echo "one" > a.txt
echo "two" >> a.txt
echo "three" > a.txt
pushd src
popd
cat a.txt
```

**CMD**

```bat
mkdir demo\src
cd demo
(echo one)> a.txt
(echo two)>> a.txt
(echo three)> a.txt
pushd src
popd
type a.txt
```

**PowerShell**

```powershell
mkdir -Force demo/src
cd demo
Set-Content a.txt "one"
Add-Content a.txt "two"
Set-Content a.txt "three"
pushd src
popd
Get-Content a.txt
```

Second question: `node -e "process.exit(1)"` fails. What is printed by each of these?

- bash: `node -e "process.exit(1)" && echo A; echo B`
- CMD: `node -e "process.exit(1)" && echo A & echo B`
- PowerShell: `node -e "process.exit(1)"; echo B`

&nbsp;

&nbsp;

&nbsp;

### Answers

All three print `three`: the last `>` (or `Set-Content`) replaced the file, so `one` and `two` are gone.
You are in `demo`, because `popd` returned you from `src`.

Second question: each prints only `B`. `A` is skipped in bash and CMD because the first command failed.
The PowerShell line never mentions `A`; `;` simply carries on after a failure.

## Key points

- Where am I: `pwd` (bash, PowerShell) or `cd` (CMD).
- `>` overwrites a file, `>>` appends to it.
- `&&` is fine in bash and CMD, not in PowerShell 5.1.
- In PowerShell 5.1 type `curl.exe`, not `curl`.
- Deleting from the terminal is permanent.

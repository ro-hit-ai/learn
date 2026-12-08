# Git basics

**Git** is a version control system: it records **snapshots** of your project over time.
With Git you can see what changed, go back to an older version, and try ideas safely on a separate branch.
Every professional team uses it, and so will you from today.


## Mental model

Git is a **camera for your project folder**. You arrange the shot by choosing what goes in it
(`git add`, the staging area), then press the shutter (`git commit`). Every photo gets an ID and a caption.
A **branch** is just a sticky label that points at the latest photo in one series of photos.

## Words you need

- **Repository (repo):** a project folder that Git is tracking. Git keeps its data in a hidden `.git` folder inside it.
- **Commit:** one saved snapshot, with a message saying what changed and why.
- **Branch:** a named line of commits. The main one is called `main`.

## The three areas

Git moves your changes through three places:

```
working directory  --git add-->  staging area  --git commit-->  repository (history)
 (files you edit)                (what goes into                 (saved snapshots)
                                  the next commit)
```

The **staging area** lets you choose exactly what goes into a commit. You might change five files
but only commit two of them.

## One-time setup

Git stamps every commit with your name and email:

```bash
git config --global user.name "Asha Rao"
git config --global user.email "asha@example.com"
git config --global init.defaultBranch main
```

## The everyday commands

| Command | What it does |
|---|---|
| `git init` | turn the current folder into a repository |
| `git status` | show what changed, what is staged, and which branch you're on. **Run it often.** |
| `git add index.html` | stage one file |
| `git add .` | stage every change in this folder |
| `git commit -m "Add contact form"` | save the staged changes as a commit |
| `git commit -am "Fix typo"` | stage all **already-tracked** files and commit in one step |
| `git diff` | show unstaged changes line by line |
| `git log --oneline` | show the history, one line per commit |

A good commit message says **what** changed in the present tense: `Add login form`, `Fix footer on mobile`.
Commit small and often; each commit should be one idea.

## Branches

A branch lets you work on something without touching `main` until it is ready.

```bash
git branch                 # list branches (* marks the current one)
git switch -c add-footer   # create a new branch and switch to it
git switch main            # go back to main
git merge add-footer       # bring add-footer's commits into the current branch (main)
git branch -d add-footer   # delete the branch once it's merged
```

*CMD does not treat `#` as a comment: type only the part before it.*

(Older tutorials use `git checkout -b name`; `git switch -c name` does the same thing.)

To see branches as a picture: `git log --oneline --graph --all`.

## Ignoring files

Some files should never be committed: `node_modules/`, `.env` files with secrets, build output.
List them in a file called `.gitignore`:

```
node_modules/
.env
dist/
```

## Common mistakes

- **Forgetting to stage.** `git commit` says *nothing added to commit*. Run `git add` first, and check with `git status`.
- **`git add .` before a `.gitignore` exists.** You commit `node_modules/` or `.env` secrets. Write `.gitignore` first.
- **Vague messages** like `update` or `fix`. Future you can't tell what changed. Say what and why.
- **Giant commits** mixing unrelated changes. Commit one idea at a time.
- **Experimenting on `main`.** Make a branch; `main` should always work.
- **Not knowing which branch you're on.** `git status` tells you. Check it before committing.

## Interview questions

**1. What is the staging area and why does it exist?**
It's the list of changes that will go into the next commit. It lets you commit some changes and leave others for later.

**2. What is a branch, technically?**
A movable pointer (a name) that points to a commit. New commits move the pointer forward.

**3. What is the difference between `git merge` and `git rebase`?**
Merge joins two histories and can add a merge commit. Rebase replays your commits on top of another branch for a straight history. Don't rebase commits others already pulled.

**4. How do you undo your last commit but keep the changes?**
`git reset --soft HEAD~1` if it isn't pushed yet. If it is pushed, use `git revert <commit>`, which adds a new commit that undoes it.

**5. What is `.gitignore`, and does it affect files already committed?**
It lists files Git should not track. Files already committed stay tracked until you run `git rm --cached <file>`.

## Key points

- Edit, `git add`, `git commit`. Check with `git status` between every step.
- The staging area decides what goes into the next commit.
- Commits are snapshots with a message; small and frequent is best.
- Branches keep experiments away from `main` until you merge them.
- Never commit secrets: put `.env` in `.gitignore`.

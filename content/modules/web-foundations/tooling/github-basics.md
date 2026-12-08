# GitHub

**Git** runs on your computer. **GitHub** is a website that hosts Git repositories online, so you can
back up your work, share it, and collaborate. Your GitHub profile is also your portfolio: employers will look at it.


## Mental model

Your laptop and GitHub hold **two copies of the same photo album**. `push` sends your new pages up,
`pull` brings their new pages down, and `clone` makes a fresh copy of the whole album.
A **pull request** is a "please add these pages" request, with a place to discuss them before they go in.

## Remotes

A **remote** is a copy of your repository somewhere else, usually on GitHub.
By convention the main remote is called **`origin`**.

```bash
git remote add origin https://github.com/asha/hello-git.git   # connect once
git remote -v                                                  # show remotes
```

*CMD does not treat `#` as a comment: type only the part before it.*

## Push, pull, clone

| Command | Direction | What it does |
|---|---|---|
| `git push` | your computer -> GitHub | upload your new commits |
| `git pull` | GitHub -> your computer | download new commits and merge them into your branch |
| `git clone <url>` | GitHub -> your computer | download a whole repository (all history) into a new folder |

The first push of a branch needs `-u` to link it with the remote branch:

```bash
git push -u origin main
```

After that, plain `git push` and `git pull` know where to go.

`git clone` already sets up `origin` for you, so you never run `git init` or `git remote add` in a cloned repo.

## Signing in

GitHub no longer accepts your account password for `git push`. On Windows, Git for Windows includes
**Git Credential Manager**: the first time you push, a browser window opens, you sign in to GitHub once,
and it remembers you. (On macOS/Linux you can use the GitHub CLI `gh auth login`, or a personal access token.)

## Pull requests

A **pull request (PR)** is how you propose changes on GitHub. Even when you work alone, PRs are good
practice: they show the change as a diff and keep `main` clean.

The workflow:

1. Create a branch: `git switch -c update-readme`
2. Commit your changes on it.
3. Push the branch: `git push -u origin update-readme`
4. On GitHub, click **Compare & pull request**, describe the change, and create the PR.
5. Review the **Files changed** tab (a teammate would comment here).
6. Click **Merge pull request**.
7. Back on your machine, update `main`: `git switch main` then `git pull`.

## Creating a repository on GitHub

When you already have a local repo, create an **empty** repository on GitHub: no README, no .gitignore,
no license. Otherwise GitHub creates a commit you don't have locally and your first push is rejected.

## Common mistakes

- **Creating the GitHub repo with a README** when you already have a local repo. The first push is rejected. Create it empty.
- **Pushing secrets.** A `.env` file on GitHub is public forever in the history. Rotate the keys and add `.env` to `.gitignore`.
- **Not pulling before you start work.** You end up with conflicts. `git pull` first.
- **Typing your GitHub password.** It is rejected; sign in through the browser (Git Credential Manager) or use a token.
- **Forgetting `-u` on the first push of a branch**, then wondering why plain `git push` complains.

## Interview questions

**1. What is the difference between `git fetch` and `git pull`?**
`fetch` downloads new commits but changes nothing in your branch. `pull` is `fetch` plus a merge (or rebase) into your branch.

**2. What is `origin`?**
The default name of the remote repository you cloned from or connected to.

**3. What is a pull request and why use one?**
A request to merge a branch, shown as a diff on GitHub. It enables review, discussion and automatic checks before code reaches `main`.

**4. What is a merge conflict and how do you resolve it?**
Two branches changed the same lines. Git marks them with `<<<<<<<`, `=======` and `>>>>>>>`; you edit to the correct version, then `git add` and commit.

**5. What is the difference between a fork and a clone?**
A fork is a copy of someone's repository under your GitHub account. A clone is a copy on your own computer.

## Key points

- Git is the tool; GitHub hosts repositories online.
- `origin` is the usual name of your GitHub remote.
- `push` uploads, `pull` downloads and merges, `clone` copies a whole repo.
- First push of a branch: `git push -u origin <branch>`.
- Pull requests: branch, push, open PR, review, merge, then `git pull` on `main`.

# 集中發布預覽、授權與執行

## 目錄

- [五、發布預覽與授權](#五發布預覽與授權)
- [六、上傳作業](#六上傳作業)
  - [6.1 準備提交](#61-準備提交)
  - [6.2 推送](#62-推送)

## 五、發布預覽與授權

在 branch、stage、commit、push 或建立 PR 之前輸出一份完整發布預覽。這是正常主線最後一次詢問；詢問後若執行結果符合預覽，就連續完成 commit、push、適用的 PR 與發布後驗證，不得在各步驟間重複詢問。Git remote 若曾依 4.2 修改，須把已核准的舊 URL、新 URL 與驗證結果納入：

```text
Local root:
GitHub repository:
Environment check mode: full / basic
Up-front optional checks: selected / skipped
Skipped install or upgrade actions:
Required tools ready: yes / no
Remote URL:
Remote change performed:
Verified push URL:
Remote state: existing / empty initial publish
Current branch:
Target branch:
Local branch action: none / create / switch
Ahead / behind:
Files to add:
Files to modify:
Files to delete:
Untracked files excluded:
Exact stage paths and commands:
Markdown allowlist:
Local control exclusions: .codex/
README comparison:
Secret scan:
Proposed commit message:
Exact push command:
Push config overrides:
Pre-push hook: absent / reviewed path and hash
Pull Request route: none / required / conditional fallback
Exact fallback branch and commands: none / <fully expanded commands>
Exact PR title, body and command: none / <fully expanded values>
Post-publish checks: required checks plus selected optional checks
```

`Required tools ready` 為 `no` 時，不得提供 commit 或 push 同意選項；先回到第三節完成必要工具處理，或安全終止發布。

若有警訊，禁止提供「仍然直接推送」作為預設選項。所有安全閘門通過後，必須在同一則等待使用者回覆的訊息中顯示完整預覽、所有命令與選項，並明確詢問：

```text
請選擇：
1. 同意依上述預覽連續執行本機分支動作、暫存、commit、push，以及明列的 PR 路徑與發布後驗證
2. 返回修正檔案清單、commit 訊息或發布路徑
3. 終止，維持目前本機狀態
```

只有明確選擇 1 才可進入 6.1 並記錄 `publish-authorized`；先前的「請發布」、倉庫確認、前置偏好或必要修正同意均不能代替這個 gate。本項授權只涵蓋預覽中逐項明列的本機分支建立／切換、stage、commit、唯一 push 目標，以及適用時完整明列的 PR 或條件式備援路徑。未列出的分支、第二個 remote、force push、額外 commit、PR 或其他遠端寫入一律不在授權內。

選擇 1 後，若任何不變條件與預覽不符，立即停止並回報差異，不得在執行途中另問一題後擴張本次授權。要改變檔案、commit 訊息、branch、push URL、push 命令或 PR 路徑，必須回到本節重新產生整份預覽與單一執行授權。

## 六、上傳作業

### 6.1 準備提交

- 只執行第五節預覽且已核准的本機分支動作；建立非破壞性的保護分支或記錄目前 commit SHA時，不得覆蓋既有分支。
- 在 stage 與 commit 前使用已核准的發布分支；若預設分支受保護，功能分支的建立與切換必須已列入預覽。
- 逐一 stage 本次確認過的檔案；優先使用 `git add -- <path...>`，不要未檢查就使用 `git add -A`。
- stage 完成後再次執行 Markdown 白名單與整個 `.codex/` 的本機控制檔檢查；`README.md` 是唯一允許的 `.md`。
- 檢查 staged diff：

```bash
git diff --cached --check
git diff --cached --stat
git diff --cached --name-status
git diff --cached --name-only -- '.codex/**'
git diff --cached
```

`git diff --cached --name-only -- '.codex/**'` 必須完全無輸出；只要出現任何 `.codex/` 路徑，立即解除該路徑的暫存並中止。

- 確認 staged 內容與預覽相符後，使用能描述成果的 commit 訊息：

```bash
git commit -m "<clear summary>"
```

若沒有差異，不建立空 commit。

commit 完成後立即記錄新的 commit SHA、訊息與工作樹狀態。若 staged 內容、commit 訊息、目前分支、remote 與已核准預覽一致，直接進入 6.2；不得再次詢問 push。若沒有差異、commit 失敗或結果偏離預覽，停止並回報，不得推送。

### 6.2 推送

再次驗證目前本機分支與所有目標／功能分支名稱均通過第一節的安全規則。直接更新預設分支時，目前本機分支必須等於 `${DEFAULT_BRANCH}`；否則停止或改採已核准的功能分支流程。緊接 push 執行前重新執行 `git remote get-url --push --all "${REMOTE_NAME}"`；輸出必須恰有一個 URL，並等於預覽中已確認的倉庫，否則中止。

直接更新預設分支的候選命令使用完整 refspec，不得使用前導 `+`：

```bash
git \
  -c "remote.${REMOTE_NAME}.mirror=false" \
  -c "push.pushOption=" \
  push --set-upstream --no-follow-tags --recurse-submodules=no \
  "${REMOTE_NAME}" \
  "refs/heads/${DEFAULT_BRANCH}:refs/heads/${DEFAULT_BRANCH}"
```

若預設分支受保護，從已建立的功能分支推送後透過 Pull Request 合併：

```bash
git \
  -c "remote.${REMOTE_NAME}.mirror=false" \
  -c "push.pushOption=" \
  push --set-upstream --no-follow-tags --recurse-submodules=no \
  "${REMOTE_NAME}" \
  "refs/heads/<feature-branch>:refs/heads/<feature-branch>"
```

在執行 push 前，再次檢查 `remote.${REMOTE_NAME}.mirror` 未設定或為 `false`，並重新列出 `push.followTags`、`push.recurseSubmodules`、`push.pushOption`、pre-push hook、目前 commit SHA、remote、唯一實際 push URL 與目標分支。所有值必須與第五節已核准的預覽一致；一致時自動執行已核准的完整單一 push 命令，不再詢問。任何值不符時停止並回報，保留本機 commit，不得修改遠端。

功能分支 push 成功後，只有第五節已把 Pull Request 的 base、head、title、body 與完整命令列入單一發布執行授權時，才可自動建立 Pull Request：

```bash
gh pr create \
  --repo "${GITHUB_ACCOUNT}/${GITHUB_REPOSITORY}" \
  --base "${DEFAULT_BRANCH}" \
  --head "<feature-branch>" \
  --title "<title>" \
  --body "<summary and verification>"
```

若第五節明列並核准「直接 push 因 branch protection 被拒時改採功能分支與 PR」的條件式備援，必須預先顯示精確功能分支名稱、建立方式、push refspec 與 PR 命令。只有 GitHub 明確回報符合該條件時才自動執行；其他 push 失敗一律停止。未在預覽中明列的 PR 不得於 push 後臨時詢問或建立。

不得為了繞過保護規則而 force push、使用 `--mirror`、`--all` 或任何帶前導 `+` 的 refspec。若直到本節才發現 repository 不存在或不可讀，立即中止並回到 2.4；不得在推送階段臨時建立，也不得自行猜測可見性。

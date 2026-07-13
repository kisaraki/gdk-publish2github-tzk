# 上傳前安全閘門

## 目錄

- [4.1 驗證本機 repository](#41-驗證本機-repository)
- [4.2 驗證或修正 Git remote](#42-驗證或修正-git-remote)
- [4.3 驗證遠端身分](#43-驗證遠端身分)
- [4.4 取得並比較遠端](#44-取得並比較遠端)
- [4.5 排除 Markdown 與本機控制檔](#45-排除-markdown-與本機控制檔)
- [4.6 必須中止並警告的情況](#46-必須中止並警告的情況)
- [4.7 檢查敏感內容](#47-檢查敏感內容)

## 4.1 驗證本機 repository

執行並保留結果：

```bash
git rev-parse --show-toplevel
git status --short --branch
git branch --show-current
git remote -v
git log -1 --oneline
```

確認目前目錄不是其他 repository 的子目錄、沒有巢狀 `.git`，且專案識別檔（如 `README.md`、首頁、套件清單或主要原始碼）符合預期。

## 4.2 驗證或修正 Git remote

只有 4.1 已證明目前位於正確的本機 repository，才可處理 remote。若 2.2 曾標記「遠端身分待驗證」，先補做候選倉庫的 `gh repo view`、README 與檔案樹查詢。通過後同時讀取所有 fetch URL、Git 實際解析的 push URL，以及顯式設定的 `pushurl`：

```bash
git remote get-url --all "${REMOTE_NAME}"
git remote get-url --push --all "${REMOTE_NAME}"
git config --get-all "remote.${REMOTE_NAME}.pushurl"
```

`git config --get-all` 在沒有顯式 `pushurl` 時可能以非零狀態結束但不輸出內容；先確認鍵確實不存在，將此情況記為 `none`，不要誤判成網路或倉庫檢查失敗。

- fetch URL 恰有一個，且實際 push URL 也恰有一個；兩者都指向新確認倉庫的 HTTPS 或等價 SSH URL：不修改，繼續。
- fetch URL 指向修正前的舊目標，且沒有顯式 `pushurl`：準備 `set-url` 候選操作，修改後必須重新驗證實際 push URL 已隨 fetch URL 更新。
- fetch URL 指向修正前的舊目標，但唯一顯式 push URL 已正確指向新確認倉庫：只準備修改 fetch URL，保留並重新驗證該 push URL。
- remote 指向第三個未預期倉庫：中止並警告，不得自動覆寫。
- remote 不存在：準備 `remote add` 候選操作。
- 存在一個顯式 `pushurl`，但仍指向修正前的舊目標：中止一般流程並顯示該值。修正預覽可同時列出新的 fetch URL 與 `git config --unset-all "remote.${REMOTE_NAME}.pushurl"`；只有使用者明確核准整份預覽，才可移除舊值，讓 push 回退到新 fetch URL。
- 存在多個 push URL、額外第三方 URL，或無法判斷等價目標：中止一般 remote 修正。不得自動挑選第一個、逐一推送或靜默刪除；精確清理方案必須作為下一份合併修正預覽中的獨立項目取得核准。

任何 remote 寫入前都要顯示精確預覽並取得明確同意。先完成所有仍可安全執行的檢查，把 remote 動作與同一輪已知的工具、登入、Git identity、credential helper 或其他必要修正合併到 3.2 的「工具與必要修正預覽」；若 remote 是唯一已知動作且已阻塞後續檢查，才以同樣格式單獨形成最早阻塞點的合併修正 gate。不得剛發現 remote 問題就立即打斷，也不得與 branch、stage、commit、push 或 PR 授權混為一談。remote 項目至少顯示：

```text
Remote action : set-url / add / optional approved pushurl cleanup
Remote name   : ${REMOTE_NAME}
Current fetch URLs : <all current fetch URLs or absent>
Current push URLs  : <all resolved push URLs or absent>
Explicit pushurls  : <all explicit pushurl values or none>
Proposed fetch URL : https://github.com/${GITHUB_ACCOUNT}/${GITHUB_REPOSITORY}.git
Proposed push URL  : <the one verified HTTPS or equivalent SSH URL>

此項將依「工具與必要修正預覽」的合併選項決定是否執行。
```

只有合併修正 gate 明確核准該 remote 項目，才可執行預覽中的單一 `git remote set-url` 或 `git remote add`；若同一份預覽另列出已核准的舊 `pushurl` 清理，才可接著執行該一項清理。不得接受多目標 push。修改後立即重新執行三個 URL／設定查詢，再進入 4.3 驗證遠端身分；未核准或回答不明確時停止。更新技能變數或 remote 皆不構成發布執行授權。

## 4.3 驗證遠端身分

```bash
gh repo view "${GITHUB_ACCOUNT}/${GITHUB_REPOSITORY}" \
  --json nameWithOwner,url,defaultBranchRef,isEmpty
git remote get-url --all "${REMOTE_NAME}"
git remote get-url --push --all "${REMOTE_NAME}"
git config --get-all "remote.${REMOTE_NAME}.pushurl"
```

只有以下條件同時成立才可繼續：

- `nameWithOwner` 等於 `${GITHUB_ACCOUNT}/${GITHUB_REPOSITORY}`。
- fetch URL 恰有一個且等於預期 HTTPS URL 或等價 SSH URL。
- Git 實際解析的 push URL 恰有一個，且也指向同一個已確認的 owner/repository；顯式 `pushurl` 不得留下額外或舊倉庫目標。
- 非空倉庫的遠端預設分支符合預期，或差異已由使用者明確核准。
- 空倉庫必須明確標記 `EMPTY REPOSITORY`；說明遠端沒有 README、檔案樹或共同歷史可比對，並把「以目前本機專案建立第一個分支與內容」列入第五節的單一發布執行授權，不得另開一題。空倉庫的 `defaultBranchRef` 為空不視為錯誤。

若 remote 仍不存在或 URL 不符，表示 4.2 未完成或驗證失敗，必須中止；不得在本節臨時新增或覆寫後繼續。

接著檢查可能擴張 push 範圍的有效 Git 設定與 pre-push hook：

```bash
git config --show-origin --get-all "remote.${REMOTE_NAME}.mirror"
git config --show-origin --get-all push.followTags
git config --show-origin --get-all push.recurseSubmodules
git config --show-origin --get-all push.pushOption
git config --show-origin --get core.hooksPath
git rev-parse --git-path hooks/pre-push
```

- `remote.${REMOTE_NAME}.mirror` 必須未設定或有效值為 `false`。若為 `true`，停止會受影響的後續操作，把來源與精確候選修正併入下一個最早阻塞點的「工具與必要修正預覽」；核准並重新驗證後才能繼續。
- `push.followTags`、`push.recurseSubmodules` 與所有 `push.pushOption` 值都要列入發布預覽；候選 push 命令仍必須明確使用 `--no-follow-tags`、`--recurse-submodules=no`，並以一次性 `-c push.pushOption=` 清空繼承的 push options。
- 解析實際 `pre-push` hook 路徑。若存在可執行 hook，顯示路徑、內容摘要與雜湊，檢查是否會執行額外 push、修改其他 remote、遞迴操作 submodule 或進行未預覽的網路寫入。無法證明安全時中止；不得為了方便而自行加上 `--no-verify` 繞過專案 hook。

## 4.4 取得並比較遠端

目標倉庫與 remote 已確認後，再同步遠端狀態。`git fetch --prune` 不會寫入 GitHub，但會更新本機 remote-tracking refs、`FETCH_HEAD`，並可能移除失效的本機追蹤 ref，因此不得稱為唯讀檢查，也不得在倉庫確認前執行。

非空倉庫執行：

```bash
git fetch --prune "${REMOTE_NAME}"
git status --short --branch
git rev-list --left-right --count \
  "${REMOTE_NAME}/${DEFAULT_BRANCH}...HEAD"
git diff --stat "${REMOTE_NAME}/${DEFAULT_BRANCH}"
git diff --name-status "${REMOTE_NAME}/${DEFAULT_BRANCH}"
git diff "${REMOTE_NAME}/${DEFAULT_BRANCH}" -- README.md
git ls-tree -r --name-only "${REMOTE_NAME}/${DEFAULT_BRANCH}"
git ls-files
```

空倉庫沒有 `${REMOTE_NAME}/${DEFAULT_BRANCH}` 可供比較，不得執行會把缺少遠端分支誤判為一般錯誤的 `rev-list` 或 `diff`。改為執行：

```bash
git ls-remote "${REMOTE_NAME}"
git status --short --branch
git ls-files
```

確認 `ls-remote` 沒有既有 branch/tag，並把所有核准的本機專案檔案視為首次發布新增項目逐一預覽；若遠端並非真正空白，立即中止並改回非空倉庫流程。

另外列出 untracked、ignored、大型檔案與刪除項目。確認 `.gitignore` 沒有使必要網站或程式檔案漏傳，也沒有把憑證、快取或建置垃圾納入。

## 4.5 排除 Markdown 與本機控制檔

將下列規則視為不可省略的上傳白名單：

- 所有 `.md` 檔案中，只允許根目錄 `README.md` 進入 staged commit。
- 排除整個 `.codex/`，以及其他只用於控制 Codex、發布流程、代理程式或本機環境的檔案。
- 不要把 `.github/` 一律排除；先判斷其中的 workflow、Pages 設定或範本是否是專案運作必要項目。非必要的發布控制檔仍須排除。
- 若其他 Markdown 已被 Git 追蹤，保留本機檔案，但不得 stage 其修改、刪除或重新命名。
- 使用明確路徑 `git add -- <approved-path...>`；禁止未檢查就執行 `git add -A`、`git add .` 或 `git commit -a`。

先列出全部 Markdown 與本機控制檔：

```bash
git ls-files '*.md'
git status --short --untracked-files=all -- '*.md'
git status --short --ignored
git check-ignore -v -- .codex/
```

將整個 `.codex/` 寫入 `.git/info/exclude`，避免改動會上傳的 `.gitignore`：

```text
.codex/
```

在 commit 前執行 staged 白名單檢查。PowerShell 範例：

```powershell
$stagedMarkdown = @(
    git diff --cached --name-only |
    Where-Object { [IO.Path]::GetExtension($_) -ieq ".md" }
)
$unexpectedMarkdown = @(
    $stagedMarkdown |
    Where-Object { $_ -cne "README.md" }
)
if ($unexpectedMarkdown.Count -gt 0) {
    git restore --staged -- $unexpectedMarkdown
    throw "中止：staged 中包含 README.md 以外的 Markdown。"
}
```

再確認 staged 清單不含任何本機控制檔：

```bash
git diff --cached --name-status
git diff --cached --name-only
git diff --cached --name-only -- '.codex/**'
```

最後一個機械式檢查 `git diff --cached --name-only -- '.codex/**'` 必須完全無輸出；只要出現任何路徑，立即解除該 `.codex/` 路徑的暫存並中止。只要 staged 清單出現 `README.md` 以外的 `.md`、任何 `.codex/` 路徑或其他發布控制檔，也必須立即解除暫存並中止，不得在同一次流程中直接放行。

## 4.6 必須中止並警告的情況

遇到任一情況，立即停止在 commit 或 push 之前，清楚列出證據、可能影響與安全處理建議：

- GitHub 帳號、repository、remote URL 或預設分支不符。
- 非空倉庫與本機沒有共同 commit 歷史，或看起來是不同專案。已在 4.3 明確標記並核准的空倉庫首次發布是唯一例外。
- 本機落後遠端且尚未安全整合遠端變更。
- 推送需要 force、歷史重寫或刪除遠端內容。
- `README.md` 消失、專案名稱或倉庫連結突變、主要章節被大量替換，且無法由本次需求解釋。
- 檔案樹出現大量或無法解釋的刪除、重新命名、根目錄搬移、巢狀 repository，或另一套專案的 manifest／首頁。
- 新增 `.env`、私鑰、access token、密碼、雲端憑證、資料庫備份、個資或其他敏感內容。
- 出現不適合 Git 的大型二進位檔、套件快取、相依套件目錄或建置產物，且未確認 Git LFS／忽略規則。
- branch protection、權限、組織政策或 CI 規則不允許直接推送。
- staged 內容包含 `README.md` 以外的 Markdown、任何 `.codex/` 路徑或非必要的 Codex／GitHub 發布控制檔。
- 差異太大，無法在合理範圍內逐項說明其來源。
- 任何檢查命令失敗，導致 repository 身分或差異無法證明。

把下列數量視為強制人工複核警訊，而不是自動合理化：

- 刪除達追蹤檔案的 25%，或一次刪除 10 個以上檔案。
- `README.md` 超過約 40% 行數被替換。
- 出現未預期的根目錄名稱、部署入口或主要技術棧變更。

## 4.7 檢查敏感內容

優先使用最新版可信任 secret scanner（例如 Gitleaks）。至少檢查：

- `.env*`、`*.pem`、`*.key`、`id_rsa*`、credential、backup、database 檔案。
- `token`、`secret`、`password`、API key 與 GitHub token 常見格式。
- staged diff 中的高熵字串及新加入的設定檔。

敏感內容檢查本身是必要檢查。若主線流程已有 `rg`、Git diff 與檔名模式等方式可完成上述最低檢查，額外執行特定 secret scanner 屬非必要輔助檢查，只依 3.0 的 B 選項執行，不得在此再次詢問；若使用者未選或該檢查直到後段才成為新建議，預設跳過並記錄。若沒有其他方法可完成最低檢查，該 scanner 或等效工具即轉為必要工具，依 3.2 的下一份合併修正授權處理。

偵測到疑似秘密時不得上傳。立即中止並列出檔案、證據與建議修正方式；未經使用者明確要求，不得自行刪除內容或修改 `.gitignore`。若秘密可能已被提交或外洩，提醒使用者撤銷或輪替憑證。

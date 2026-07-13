# 確認 GitHub 發布目標

## 目錄

- [一、解析變數](#一解析變數)
- [二、要求使用者確認目標倉庫](#二要求使用者確認目標倉庫)
  - [2.1 第一次確認](#21-第一次確認)
  - [2.2 修正倉庫變數](#22-修正倉庫變數)
  - [2.3 候選修正後再次確認](#23-候選修正後再次確認)
  - [2.4 候選倉庫不存在或不可讀時](#24-候選倉庫不存在或不可讀時)

## 一、解析變數

在開始時輸出：

```text
Skill        : publish-to-github ${SKILL_VERSION}
GitHub owner : ${GITHUB_ACCOUNT}
Repository   : ${GITHUB_REPOSITORY}
Branch       : ${DEFAULT_BRANCH}
Remote       : ${REMOTE_NAME}
Expected URL : https://github.com/${GITHUB_ACCOUNT}/${GITHUB_REPOSITORY}.git
```

同時接受等價 SSH URL：

```text
git@github.com:${GITHUB_ACCOUNT}/${GITHUB_REPOSITORY}.git
```

若變數留白、含 placeholder、與使用者已指定的值不一致，不得進入上傳流程；轉入下一節的修正或終止分支。

在顯示第一次確認前，先把所有變數當作不可信輸入驗證：

- `GITHUB_ACCOUNT` 與 `GITHUB_REPOSITORY` 必須是單一名稱，不得是 URL、不得含 `/`、反斜線、空白、控制字元或以 `-`、`+` 開頭；後續使用時仍須完整加上引號。
- `DEFAULT_BRANCH` 不得以 `-`、`+` 或 `refs/` 開頭，不得含空白、控制字元或 refspec 的 `:`，且必須通過 `git check-ref-format --branch "${DEFAULT_BRANCH}"`。
- `REMOTE_NAME` 僅允許英文字母、數字、點、底線與連字號，且第一個字元必須是英文字母或數字；拒絕任何以選項形式開頭、含 `/`、`:`、空白或控制字元的值。
- 功能分支名稱也必須套用與 `DEFAULT_BRANCH` 相同的驗證。任何驗證失敗時只提供「修正」或「終止」，不得把原值插入 Git 或 `gh` 命令。

## 二、要求使用者確認目標倉庫

在完成本節以前，只能提出建立、修正或確認目標倉庫所必要的問題。環境檢查範圍、選用檢查、安裝、登入、Git 設定、remote、commit、push 與 PR 等問題一律延後；第一次確認題目必須是使用者看到的第一個發布選擇 gate。

### 2.1 第一次確認

在執行環境安裝、Git remote 修改、commit 或 push 之前，必須在同一則等待使用者回覆的訊息中完整顯示下列題目與選項：

```text
publish-to-github ${SKILL_VERSION}

即將發布至：${GITHUB_ACCOUNT}/${GITHUB_REPOSITORY}
倉庫網址：https://github.com/${GITHUB_ACCOUNT}/${GITHUB_REPOSITORY}
目標分支：${DEFAULT_BRANCH}
Git remote：${REMOTE_NAME}

請確認目標倉庫是否正確：
1. 正確，繼續檢查
2. 不正確，修正倉庫
3. 不正確，終止發布
```

必須顯示從 `SKILL.md` 實際讀取的完整 `SKILL_VERSION`，並等待使用者明確選擇；不得把版本、題目或選項拆到工作進度更新訊息中，也不得根據目前 remote、資料夾名稱、先前對話或 GitHub 登入帳號替使用者回答。

- 選擇「正確」：記錄已確認的 `owner/repository`，進入目標確認後的前置選項集中確認。
- 選擇「修正」：進入 2.2，尚不得修改 Git remote 或進行任何遠端寫入。
- 選擇「終止」：立即停止，不修改 `.codex/skills/publish-to-github/SKILL.md` 的「專案變數」區塊、Git remote、index、commit 或遠端狀態，並回報已安全終止。
- 回答不明確或沒有回答：視為未確認並停止等待，不得自動選擇繼續。

### 2.2 修正倉庫變數

要求使用者提供新的 GitHub owner 與 repository 名稱；只有使用者同時要求變更時，才修改 `DEFAULT_BRANCH` 或 `REMOTE_NAME`。所有候選值必須重新通過第一節的字元、選項注入及 `git check-ref-format` 驗證。先顯示舊值與候選新值：

```text
舊目標：${GITHUB_ACCOUNT}/${GITHUB_REPOSITORY}
新目標：<new-owner>/<new-repository>
分支：${DEFAULT_BRANCH}
Remote：${REMOTE_NAME}
```

修正前必須完成：

1. 檢查 owner 與 repository 不是空白、placeholder、URL、含 `.git` 的字串或不合法名稱。
2. 若 `gh` 已可用且已登入，使用下列唯讀查詢確認倉庫存在、登入者有權查看，並取得身分、README 與根目錄檔案樹；若 `gh` 尚未完成環境檢查，明確標記「遠端身分待驗證」，不得安裝工具或登入後自行跳過此檢查。

```bash
gh repo view "<new-owner>/<new-repository>" \
  --json nameWithOwner,url,description,homepageUrl,defaultBranchRef,isEmpty
gh api "repos/<new-owner>/<new-repository>/contents" --jq ".[].name"
gh api \
  -H "Accept: application/vnd.github.raw+json" \
  "repos/<new-owner>/<new-repository>/readme"
```

先執行 `gh repo view`。只有 `isEmpty` 為 `false` 時才查詢 contents 與 README；空倉庫沒有檔案樹或 README，不應因後兩個端點回傳 `404` 而誤判不存在。非空倉庫缺少 README 時，記錄「無 README」並繼續比較其他識別資料。

3. 在遠端資料可讀時，比較候選倉庫名稱、首頁、README、預設分支及根目錄檔案樹與本機專案；若像是其他專案，提出警告並只提供「重新輸入」或「終止」。若 `gh repo view` 無法確認倉庫存在與存取權，依 2.4 處理，不得假設倉庫可見性或直接建立。若是已確認身分的空倉庫，明確顯示「遠端為空，無內容可比對」，並在 2.3 的第二次確認中一併提示。
4. 依序執行下列命令，確認整個 `.codex/` 沒有任何 tracked 或 staged 檔案，且已被忽略：

```bash
git ls-files -- '.codex/'
git diff --cached --name-only -- '.codex/'
git status --short --ignored --untracked-files=all -- '.codex/'
git check-ignore -v .codex/
```

`git ls-files` 或 staged 查詢只要輸出 `.codex/` 內任何路徑，立即中止；`.git/info/exclude` 對已追蹤檔案無效。若 `.codex/` 未追蹤但尚未完整排除，不得在目標確認前另問本機排除規則的寫入授權，也不得先修改技能設定；先將候選目標標記為「設定待寫入」，完成 2.3 的目標確認後，再把 `.git/info/exclude` 的精確一行 `.codex/` 與技能變數差異合併到 3.2 最早的「工具與必要修正預覽」。寫入後重新執行全部四項檢查。只有 tracked 與 staged 查詢皆無輸出，且 ignored 狀態證明整個 `.codex/` 已排除，才能進入後續 remote 或發布操作。

格式檢查、當下可執行的唯讀檢查與 `.codex/` 排除檢查通過後，使用 `apply_patch` 只修改標準 `.codex/skills/publish-to-github/SKILL.md` 的「專案變數」YAML code block 中的對應變數；不得修改 frontmatter 或其他區塊。若 `.codex/` 排除規則待寫入，依上一段延後到目標確認後的合併修正 gate。若遠端身分仍待驗證，只允許更新這份本機技能設定；完成第三節環境檢查後，必須先補做上述 `gh repo view` 與專案比對，通過後才能修改 Git remote、commit 或 push。

```yaml
GITHUB_ACCOUNT: "<new-owner>"
GITHUB_REPOSITORY: "<new-repository>"
```

若使用者明確指定新分支或 remote，再一併修改：

```yaml
DEFAULT_BRANCH: "<new-default-branch>"
REMOTE_NAME: "<new-remote-name>"
```

不得用 shell 文字取代、整檔覆寫或只改記憶體中的變數。修改後立即重新讀取 `.codex/skills/publish-to-github/SKILL.md` 的「專案變數」區塊，顯示實際差異，並確認：

- 只有使用者核准的變數被修改。
- `SKILL_VERSION` 沒有被改動。
- `MARKDOWN_UPLOAD_ALLOWLIST` 與 `LOCAL_ONLY_EXCLUDES` 沒有被改動。
- 整個 `.codex/` 仍沒有 tracked 或 staged 檔案，且已被忽略，不會包含在發布 commit 中。

### 2.3 候選修正後再次確認

候選值通過格式與可用的遠端身分檢查後必須再次詢問。若技能變數已安全更新，顯示「本機技能設定：已更新」；若因 `.codex/` 排除規則尚未就緒而延後，顯示「本機技能設定：待目標確認後併入必要修正」，不得暗示已寫入：

```text
候選發布目標：
https://github.com/<new-owner>/<new-repository>
本機技能設定：<已更新 / 待目標確認後併入必要修正>

請選擇：
1. 確認新倉庫，繼續安全檢查
2. 再次修正
3. 終止發布
```

只有第二次得到明確的「確認新倉庫」才能繼續。確認後才可提出前置選項集中確認；若技能設定仍待寫入，將其與 `.git/info/exclude` 修正放入之後最早的一份合併修正預覽，完成後再重新讀取專案變數。若再次修正，重做 2.2；若終止，保留已安全寫入的技能變數，待寫入項目則維持原狀，且不得修改 Git remote、建立 commit 或 push，並清楚告知目前實際狀態。

### 2.4 候選倉庫不存在或不可讀時

`gh repo view` 或 GitHub API 無法讀取候選倉庫時，不得把「不存在」、「私人但無權限」與「暫時連線失敗」混為一談。停止修正流程並提供：

1. 重新輸入另一個已存在的 owner/repository。
2. 終止發布。
3. 使用者若明確要建立新倉庫，另行確認 owner、repository、公開／私人可見性與預設分支，再啟動獨立建立流程；建立完成後必須回到 2.2 重新查詢，並完成 2.3 的第二次確認。

不得因候選名稱看起來合理就自動建立倉庫，也不得沿用舊 remote 繼續發布。Git remote 的比較與可能修正統一延後至 4.2，先驗證目前確實位於正確的本機 repository。

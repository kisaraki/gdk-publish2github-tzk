# 發布後確認與驗證

## 七、確認作業

### 7.1 驗證 commit

```bash
git remote get-url --push --all "${REMOTE_NAME}"
git fetch "${REMOTE_NAME}" "${DEFAULT_BRANCH}"
git rev-parse HEAD
git rev-parse "${REMOTE_NAME}/${DEFAULT_BRANCH}"
git ls-remote "${REMOTE_NAME}" "refs/heads/${DEFAULT_BRANCH}"
gh api \
  "repos/${GITHUB_ACCOUNT}/${GITHUB_REPOSITORY}/commits/${DEFAULT_BRANCH}" \
  --jq ".sha"
```

直接推送預設分支時，本機 `HEAD`、remote-tracking branch、`ls-remote` 與 GitHub API 的 SHA 必須一致。使用 PR 流程時，改為確認功能分支 SHA、PR URL、base/head 與檢查狀態。

### 7.2 驗證遠端內容

```bash
git diff --quiet HEAD "${REMOTE_NAME}/${DEFAULT_BRANCH}"
git status --short --branch
gh repo view "${GITHUB_ACCOUNT}/${GITHUB_REPOSITORY}" --web
```

再次確認：

- 遠端檔案樹與預期一致。
- 遠端所有 Markdown 路徑的完整清單只有 `README.md`。
- `README.md` 可正常顯示，連結、圖片與徽章沒有斷裂。
- 沒有漏傳必要檔案，也沒有誤傳秘密、暫存或整個 `.codex/` 的本機環境與控制檔。
- GitHub Actions、branch checks、Pages 或其他部署工作已成功。
- 若使用 GitHub Pages，實際開啟首頁與主要子頁，確認 HTTP 狀態、資源路徑、主控台錯誤與部署 commit。

`gh repo view --web`、開啟 GitHub 網頁、瀏覽器主控台檢查與人工視覺檢查屬於主線流程中的非必要輔助檢查；只依 3.0 的 C 選項決定，並記載於第五節的單一發布預覽，不得在 push 後再次詢問。若使用者選擇不執行且 CLI／API／HTTP 已足以驗證 commit、遠端內容、CI／Pages 與主要頁面狀態，就跳過並回報。若因 Pages HTTP 驗證失敗、部署狀態不明、PR／branch checks 或其他失敗分支需要查看網頁狀態，則視為該分支的必要診斷步驟，自動執行且不再次詢問。

部署尚在執行時，採短間隔輪詢並持續回報；不要以「push 成功」取代網站驗證。

### 7.3 回報結果

最後輸出：

- 技能名稱與 `${SKILL_VERSION}`。
- GitHub repository URL。
- branch、commit SHA 與 commit 訊息。
- PR URL（如適用）。
- 新增、修改、刪除檔案摘要。
- CI／Pages 狀態與已驗證頁面。
- 遠端 Markdown 白名單與整個 `.codex/` 的本機控制檔排除結果。
- 未完成項目、警告或需要使用者處理的設定。

只有 commit、遠端內容及必要部署均驗證完成，才能宣告發布成功。

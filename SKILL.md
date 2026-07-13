---
name: publish-to-github
description: 安全將本機 Git repository 發布至使用者確認的 GitHub 倉庫，包含目標身分確認與修正、集中式前置選項、環境與敏感內容安全閘門、必要修正授權、單一發布執行授權，以及遠端 commit、CI 與 GitHub Pages 驗證。當使用者要求上傳、提交、推送、發布或部署專案至 GitHub，或以舊稱「publish2Github」要求執行發布時使用。
---

# 安全發布至 GitHub

## 技能中繼資料

```yaml
SKILL_VERSION: "Version 1.2(20260712)"
```

將 `SKILL_VERSION` 視為唯一版本來源。每次執行時必須在第一次目標倉庫確認訊息中顯示技能名稱與完整版本字串；不得在參考檔另行寫死版本號。

## 專案變數

```yaml
GITHUB_ACCOUNT: "kisaraki"
GITHUB_REPOSITORY: "gdk-publish2github-tzk"
DEFAULT_BRANCH: "main"
REMOTE_NAME: "origin"
MARKDOWN_UPLOAD_ALLOWLIST:
  - "README.md"
LOCAL_ONLY_EXCLUDES:
  - ".codex/"
```

將這個區塊視為唯一目標設定；不要在命令、參考檔或回覆中另行寫死帳號、倉庫、分支或 remote。修正目標設定時不得修改 `SKILL_VERSION`。

## 必須依序讀取的流程

只讀取當前階段所需的參考檔，但進入該階段前必須完整讀取對應檔案；不要只根據本頁摘要執行高風險動作。

1. 開始時讀取 [01-target-confirmation.md](./references/01-target-confirmation.md)，驗證變數並取得完整 `owner/repository` 確認。
2. 目標確認後讀取 [02-environment-readiness.md](./references/02-environment-readiness.md)，在一則前置訊息中集中詢問環境檢查範圍與所有已知的主線選用檢查，再處理必要工具。
3. 在取得遠端狀態、修改 remote、stage 或 commit 前，讀取 [03-preflight-safety.md](./references/03-preflight-safety.md) 並完成全部安全閘門；已知的必要修正必須合併成最少次數的修正授權。
4. 安全閘門通過後讀取 [04-publish-execution.md](./references/04-publish-execution.md)，顯示完整預覽，以一次發布執行授權涵蓋預覽中明列的本機 commit、push 與必要 PR 路徑。
5. push 成功後讀取 [05-post-publish-verification.md](./references/05-post-publish-verification.md)，驗證 SHA、遠端內容與必要部署。

不得跳階段。只有本技能明訂的「前置選項集中確認」、「必要修正合併授權」與「單一發布執行授權」可以合併；不得把其他回答延伸成未明列的寫入權限。

## 核心安全規則

- 狀態只能依序前進：`unconfirmed → target-confirmed → preferences-confirmed → environment-ready → preflight-clean → publish-authorized → committed → pushed → verified`。檢查失敗、回答含糊或逾時時停在當前狀態或中止，不得預設同意。
- 在 `target-confirmed` 以前，只能詢問用來建立、修正或確認目標倉庫的問題；不得詢問環境模式、選用檢查、安裝、登入、Git 設定、remote、commit、push 或 PR。
- 目標倉庫確認只確認目標，不授權任何寫入。目標確認後，先集中取得主線選用檢查偏好；必要安裝、登入、Git 設定或 remote 修正只能依精確預覽取得合併授權；branch、stage、commit、push 與 PR 則由最終完整預覽取得一次發布執行授權。
- 每一個需要使用者選擇或授權的 gate，都必須在同一則等待使用者回覆的訊息中完整顯示題目、背景資訊與所有選項。不得把題目或選項只放在工作進度更新中，再用另一則訊息單獨要求回覆。
- 詢問時機要儘可能集中在流程上游。目標確認後立即用一則前置訊息收集所有當下可預見的主線選項；多個已知必要修正要合併顯示，不得逐項詢問；完整發布預覽後只問一次執行授權。後續若檢查結果偏離已核准預覽，停止並回報，不要在執行途中臨時擴張授權。
- 非必要檢查若位於主線發布流程，必須納入目標確認後的前置選項集中詢問；若當時尚不可預見，預設跳過並在結果中說明，不得於後段另開主線詢問。若非必要檢查只因使用者選擇修正倉庫、建立新倉庫、修改 remote、採功能分支、建立 PR、處理失敗或其他分支流程而被觸發，則視為該分支的必要驗證步驟，自動執行且不在分支內再次詢問。
- 選擇基本環境檢查只能縮小環境盤點，不能省略 repository、remote、秘密、commit、push 或部署驗證。
- 每次安裝、升級、套件索引更新、登入或 Git／remote 設定寫入都要顯示必要性、來源、完整命令、影響與權限；同一檢查輪次已知的動作必須放入一則合併授權訊息。拒絕必要動作時停止；拒絕選用動作只能在其餘強制閘門仍可完成時繼續。
- 保留使用者的現有變更。不得使用 `git reset --hard`、`git clean -fd` 或 checkout 丟棄內容。
- 所有 Markdown 中只允許根目錄 `README.md` 進入發布 commit。排除 `.codex/` 與其他本機控制檔，並在 stage 前後機械式驗證。
- 不得 force push、重寫歷史、mirror/all push、刪除遠端分支、使用前導 `+` refspec、繞過 pre-push hook，或向未確認的第二個目標寫入。
- 未能證明倉庫身分、歷史、分支、權限、差異、敏感內容或唯一 push URL 安全時，立即中止，不要猜測。
- 發布執行授權必須明列 branch、stage 檔案、commit 訊息、唯一 push 目標、完整 push 命令，以及適用時的 PR 或條件式備援路徑。核准後可連續執行至發布後驗證；每一步仍須重新驗證不變條件，任何偏差立即停止，不得詢問後自行擴張操作。push 成功不等於發布成功；只有遠端 commit、檔案、CI 與必要 Pages 部署都驗證後才能宣告完成。

## 修正目標變數

只在使用者選擇「修正倉庫」且候選值通過第 01 階段的格式與遠端身分檢查後，使用 `apply_patch` 修改本 `SKILL.md` 的「專案變數」YAML 區塊。修改前確認整個 `.codex/` 未被 tracked 或 staged 且已被排除；修改後重新讀取實際值、顯示差異並再次取得目標確認。這項修改不授權 remote、commit 或 push。

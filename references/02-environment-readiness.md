# 檢查發布環境是否就緒

## 目錄

- [三、檢查作業系統與環境](#三檢查作業系統與環境)
  - [3.0 確認環境檢查範圍](#30-確認環境檢查範圍)
  - [3.1 完整識別環境](#31-完整識別環境)
  - [3.2 固定安裝工具與最新穩定環境](#32-固定安裝工具與最新穩定環境)
  - [3.3 缺少工具或設定不佳](#33-缺少工具或設定不佳)

## 三、檢查作業系統與環境

### 3.0 確認環境檢查範圍

目標倉庫確認後，在執行任何環境檢查、安裝或升級前，立刻用一則「前置選項集中確認」收集所有當下可預見的主線非必要檢查偏好。不得先問環境模式，之後再逐項詢問 secret scanner、網頁檢查或工具維護。題目至少包含：

```text
發布目標已確認。請一次選擇本次主線檢查範圍（例如：A2、B2、C2、D2）：

A. 環境檢查
1. 完整檢查
2. 基本檢查：作業系統種類／版本及 Git 是否存在

B. 額外 secret scanner
1. 使用；若尚未安裝，將精確安裝方案併入必要修正／工具動作預覽
2. 不使用；以 rg、Git diff 與檔名模式完成必要的最低敏感內容檢查

C. 發布後網頁與人工視覺輔助檢查
1. 執行
2. 不執行；以 CLI、API 與 HTTP 完成必要驗證

D. 非必要工具升級、套件索引、憑證更新與 uv 盤點
1. 檢查；若有建議動作，將精確方案集中列入工具動作預覽
2. 跳過；除非後續必要閘門無法完成
```

必須等待四組明確選擇；不得把題目或選項拆到工作進度更新訊息中。回答含糊、沒有回答或逾時都不得自動選擇模式或進入後續狀態變更。若未來新增其他可預見的主線非必要檢查，也要加入這一則集中題目，不得在後段新增零散詢問。

- A1：執行 3.1 完整檢查；這是主線流程中的非必要擴充檢查，只有使用者選擇後才執行。
- A2：本節只允許讀取作業系統種類、版本與 Git 執行檔是否存在；不得順帶檢查 CPU、shell 版本、repository root、`gh`、`uv`、套件管理器、Git identity、credential helper、登入或網路。
- B、C、D 的選擇要記錄到最終發布預覽；之後依 4.7、7.2 與 3.2 執行，不得再次詢問同一偏好。
- 集中確認後才進入 `preferences-confirmed`。後段新發現但不屬於已列選項的主線非必要檢查一律跳過並在最後回報；因錯誤、修正、PR 或其他分支觸發的診斷檢查則自動執行。

基本檢查依作業系統只執行：

Windows（PowerShell）：

```powershell
[System.Runtime.InteropServices.RuntimeInformation]::OSDescription
[Environment]::OSVersion.VersionString
Get-Command git -ErrorAction SilentlyContinue
```

macOS：

```bash
sw_vers -productName
sw_vers -productVersion
command -v git
```

Linux：

```bash
. /etc/os-release
printf '%s\n' "${NAME}" "${VERSION}"
command -v git
```

基本模式未提前檢查的工具，若後續強制安全閘門需要，仍必須在該閘門驗證。這屬於執行強制檢查的前置條件，不得因選擇基本模式而省略。Git 若不存在，直接進入 3.2 的安裝詢問；使用者拒絕必要安裝時停止發布。

### 3.1 完整識別環境

只有 3.0 明確選擇「完整環境檢查」時，才檢查下列項目。不要預設使用 Windows、macOS 或 Linux：

- 作業系統、版本、CPU 架構與目前 shell。
- 目前工作目錄及 Git repository 根目錄。
- `git`、GitHub CLI `gh`、指定的作業系統安裝工具、`uv` 及 HTTPS/SSH 能否使用。
- Git 使用者名稱、電子郵件、credential helper 與 GitHub 登入狀態。
- 網路、GitHub API 與目標 repository 是否可連線。

Windows 必須在 PowerShell 中檢查；不得切換至 `cmd.exe`、Git Bash、WSL、Chocolatey 或 Scoop 進行安裝：

```powershell
$PSVersionTable
[System.Runtime.InteropServices.RuntimeInformation]::OSDescription
Get-Command git, gh, uv, winget -ErrorAction SilentlyContinue
git --version
gh --version
uv --version
git rev-parse --show-toplevel
git config --get user.name
git config --get user.email
git config --get credential.helper
gh auth status
```

macOS 必須使用 Homebrew：

```bash
sw_vers
uname -m
command -v brew git gh uv
brew --version
git --version
gh --version
uv --version
git rev-parse --show-toplevel
git config --get user.name
git config --get user.email
git config --get credential.helper
gh auth status
```

Linux 必須是可使用 APT 的系統；若沒有 `apt`，不得自行改用 `dnf`、`yum`、`pacman`、Snap 或其他工具：

```bash
uname -a
command -v apt git gh uv
apt --version
git --version
gh --version
uv --version
git rev-parse --show-toplevel
git config --get user.name
git config --get user.email
git config --get credential.helper
gh auth status
```

完整模式中某個命令不存在時，記錄為「待安裝」，不要讓整組檢查因單一缺漏而跳過後續可執行的唯讀項目。

### 3.2 固定安裝工具與最新穩定環境

需要安裝或升級套件時，只能使用下列對照；不得為求方便自行替換：

| 目標環境 | 指定工具 | 使用規則 |
| --- | --- | --- |
| Windows | PowerShell | 所有偵測、安裝與升級命令都在 PowerShell 執行；可由 PowerShell 呼叫 Windows 的 `winget`，不得改用 `cmd.exe`、Chocolatey、Scoop、Git Bash 或 WSL |
| macOS | Homebrew（`brew`） | 系統工具與 `uv` 均由 `brew` 安裝或升級；不得改用 MacPorts 或手動複製執行檔 |
| Linux | APT（`apt`） | 只支援已設定可信任 APT 軟體來源的系統；不得改用 `dnf`、`yum`、`pacman`、Snap 或來源不明的安裝腳本 |
| Python、Python 套件與 Python CLI | `uv` | 使用 `uv python`、`uv run`、`uv tool` 或 uv 管理的環境；不得使用 `pip`、`python -m pip`、`pipx`、Poetry、Conda 或直接污染系統 Python |

工具選擇以工作內容為準：Git、`gh` 等作業系統工具使用對應 OS 工具；任何 Python 版本、套件、虛擬環境或 Python CLI 一律改由 `uv` 管理，即使作業系統套件管理器也能安裝該 Python 套件。

- 只透過上表指定工具及其官方來源查詢目前穩定版，不在本文件硬編版本號，也不得因此改用未列出的套件管理器。
- 主線流程中的工具升級、套件索引更新、作業系統憑證更新與 `uv` 檢查均屬非必要檢查或非必要動作，除非後續強制閘門無法完成；是否盤點由 3.0 的 D 選項一次決定。若是因修正失敗、補齊必要工具或 Python 驗證分支而進入，則依該分支規則自動完成必要診斷。
- 優先更新 Git、GitHub CLI、作業系統憑證及套件索引。
- 升級前確認與現有 repository、credential helper 及企業政策相容。
- 不為了追求版本號而安裝 nightly、preview 或來源不明的執行檔。
- 下列指令只作為建議，不得因使用者已確認倉庫就直接執行。完成可安全執行的盤點後，把同一輪已知的安裝、升級、套件索引更新、登入、Git identity 與其他必要設定動作集中成一份「工具與必要修正預覽」；每項都要顯示完整指令、來源、必要性、影響範圍與是否需要管理員權限。不得為每個工具各問一次。題目、背景、命令與選項必須放在同一則等待使用者回覆的訊息中：

```text
工具與必要修正預覽：

[R1] <tool or setting>
目前狀態：<missing / installed version / upgrade available / invalid setting>
動作：<安裝 / 升級 / 更新套件索引 / 登入 / 設定>
必要性：<必要 / 依前置偏好選用>
用途與未執行的影響：<reason and consequence>
來源與完整命令：<approved source and exact command>
影響範圍：<user / repository / system>
管理員權限、互動或重啟需求：<details>

[R2] ...

請選擇：
1. 執行全部列出的必要動作與先前選定的選用動作
2. 只執行必要動作，跳過所有選用動作
3. 不執行並終止發布
```

一次同意只授權當次畫面完整列出的動作；不得沿用倉庫確認或環境檢查模式。若盤點時只能先發現某個必要工具缺失，必須先取得該批工具動作授權，安裝後再繼續盤點；後續又發現的必要修正應累積到下一個最早的阻塞點一次詢問，不得一發現就逐項打斷。

- 選擇 1：只執行當次明列的必要與選用動作，完成後重新驗證工具與設定。
- 選擇 2：只執行必要動作；選用動作記錄為「已跳過」。若預覽中沒有必要動作，直接繼續。
- 選擇 3：不執行任何指令，不改用其他套件管理器或來源，並終止發布。
- 回答含糊、沒有回答或逾時：視為未授權，不執行。
- 這項同意只包含預覽中逐項明列的工具、`gh auth login`、Git identity、credential helper 或其他必要修正；可與後續已知的 remote 修正合併，但不包含 branch、stage、commit、push 或 PR。
- 基本模式下，只有使用者同意安裝後，才能執行該安裝所必須的最小套件管理器前置檢查；不得藉機擴張成完整環境盤點。

建議方式：

Windows（在 PowerShell 中執行）：

```powershell
winget upgrade --id Git.Git --exact
winget upgrade --id GitHub.cli --exact
winget upgrade --id astral-sh.uv --exact
```

macOS：

```bash
brew update
brew upgrade git gh uv
```

Linux：

```bash
sudo apt update
sudo apt install --only-upgrade git gh
```

若需要安裝而非升級，Windows 在 PowerShell 中使用 `winget install`，macOS 使用 `brew install`，Linux 使用 `sudo apt install`。Linux 安裝 `uv` 前先執行 `apt-cache policy uv`；只有可信任來源提供可接受版本時才執行 `sudo apt install uv`。若 APT 沒有 `uv`，立即停止並請使用者決定如何先備妥 `uv`，不得退回 `pip`、`pipx`、`curl | sh` 或其他未核准方法。

Python 工作範例：

```text
uv --version
uv python install <version>
uv venv
uv run --with <package> python <script.py>
uv tool install <python-cli-package>
```

一次性驗證依賴優先使用 `uv run --with`，不要為了執行檢查而修改專案的 `pyproject.toml`、建立不必要的 lockfile 或安裝到系統 Python。

### 3.3 缺少工具或設定不佳

- 在權限與政策允許且使用者依 3.2 的合併預覽明確同意時，才依固定對照安裝缺少的 Git、`gh` 或 `uv`；不得擅自選擇替代工具。
- Git 永遠是必要工具。本技能的遠端身分與發布後驗證需要 `gh`，因此進入相關閘門前 `gh` 也是必要工具。`uv` 只有在實際需要 Python 版本、套件、CLI 或一次性驗證依賴時才是必要工具；主線流程不得為了盤點 `uv` 而擴張基本環境檢查。
- 敏感內容檢查本身不可跳過。特定 secret scanner 可為選用；若主線流程已有其他方法可完成 4.7，只依 3.0 的 B 選項決定，不得後段再次詢問。若沒有任何既有方法可完成 4.7，所需工具即為必要並列入下一份合併修正預覽。
- 升級若只是建議，使用者跳過後可記錄並繼續；若現有版本無法完成強制檢查，或存在不可接受的安全／相容性問題，該升級屬必要動作。
- 使用者跳過必要安裝、必要升級，或必要動作失敗時，立即停止發布。不得將對應檢查標為通過，也不得 stage、commit、修改尚未核准的 remote 或 push。
- 使用者跳過選用動作時，記錄為「已跳過」；只有所有強制閘門仍可完成時才能繼續。
- 若需要系統管理員權限、重新啟動、修改全域 PATH、安裝憑證或變更企業設備政策，先說明影響並提供精確指令，等待使用者執行或授權。
- 若 `gh` 尚未登入，把 `gh auth login` 的完整命令、範圍與互動需求列入下一份合併修正預覽；取得同意後才執行，且不得要求使用者在聊天中貼出 token。
- 若 Git identity 缺失且無法從既有 repository 設定安全取得名稱與電子郵件，將所需值與 repository-local 候選命令放入同一份合併修正問題；除非使用者要求，不設定全域值。
- 若 Python 或 Python 套件缺失，先確認 `uv` 可用，再以 `uv` 安裝或執行；不得直接呼叫任何形式的 `pip`。
- 安裝或更新後重新開啟對應的 PowerShell 或 shell（如有需要），再執行版本與登入檢查。

所選環境檢查模式完成前，不得進入第四節。「基本檢查完成」只表示作業系統可識別且 Git 存在；不表示後續必要工具或安全閘門已通過。任一後續強制檢查所需工具缺少時，必須依 3.2 在最早阻塞點合併詢問；若使用者拒絕必要安裝，立即安全阻擋發布。

# Loupe：免费加密钱包追踪器，内置骗局代币与授权检查

<div align="center">

[English](../../README.md) · [Español](README.es.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · [Português](README.pt.md) · [Русский](README.ru.md) · [Türkçe](README.tr.md) · [العربية](README.ar.md) · **简体中文** · [日本語](README.ja.md) · [فارسی](README.fa.md)

</div>

<p align="center"><img src="../images/loupe-hero.png" alt="Loupe: 仪表盘：一目了然" width="900"></p>

> 看清任何加密钱包里真正有什么，在损失金钱之前发现骗局代币和高风险授权。只读：无需助记词，无需账号。

**Loupe** 是一款免费、注重隐私的 Windows 桌面应用，可以监控任何公开的加密钱包（Ethereum、Base、Arbitrum、Optimism、Polygon、BNB Chain 和 Solana）。它显示钱包持有什么，提醒你注意骗局代币（蜜罐、假代币、几乎没有流动性），列出可能让骗子清空钱包的代币授权，并在你转账前到公开的骗局举报数据库中检查地址。它是**只读的观察钱包追踪器**：你只需粘贴公开地址，因此没有助记词、没有私钥，也没有“连接钱包”按钮。

## 为什么选择 Loupe

- **只读且私密。** 无助记词、无私钥、无账号。钱包列表只保存在你自己的电脑上。
- **内置防骗保护。** 代币安全检查、代币授权（allowance）检查和骗局地址检查，用通俗的语言解释。
- **专为观察钱包而生。** 关注巨鲸、朋友、你自己的钱包或可疑地址，有变化时收到桌面提醒。
- **免费、无广告、支持 10 种语言。** 应用通过自己的服务器自动更新。

## 功能

- 观察 Ethereum、Base、Arbitrum、Optimism、Polygon、BNB Chain 和 Solana 上的任何钱包：总价值、每种代币及其占比。
- 对每个持仓做骗局与风险检查：蜜罐、无法卖出的代币、高额税费、极低流动性、全新交易池、危险的合约权限。
- **代币授权检查：** 查看哪些应用可以花费钱包里的代币，高风险和无限额授权排在最前，并附 Revoke.cash 一键链接。
- **转账前的地址检查：** 查询公开的骗局举报数据库（钓鱼、盗窃、蜜罐、混币器、制裁）。
- **代币检查器：** 粘贴任何代币合约地址，购买前获得安全报告。
- 买入、卖出、大额变动和新出现的风险代币有活动记录和桌面提醒，托盘图标让它在后台持续监控。
- **隐私模式：** 一键（Ctrl+Shift+H）模糊所有金额，适合共享屏幕。
- **应用锁：** 可选 PIN、闲置自动锁定和“立即锁定”按钮。
- 从 CSV 或文本导入钱包列表，把列表或任意钱包的持仓导出为 CSV，并保存或恢复备份文件。
- 深色和浅色主题、从右到左书写支持，以及 10 种语言：English、Español、Français、Deutsch、Português、Русский、Türkçe、العربية、简体中文、日本語。
- 应用内更新来自我们自己的更新服务器，并用数字签名验证。

## 截图导览

应用的所有界面，带编号标记。截图使用虚构的示例钱包和余额，拍摄自应用的预览版本。

### 1. 几秒钟即可开始

![几秒钟即可开始 - Loupe](../images/loupe-empty-watchlist-example-wallets.png)

1. 添加一个钱包地址
2. 加载两个示例钱包，查看 Loupe 的效果
3. 一次导入整个列表

### 2. 仪表盘：一目了然

![仪表盘：一目了然 - Loupe](../images/loupe-crypto-portfolio-dashboard.png)

1. 你关注的所有钱包的总价值
2. 最近 7 天的变化
3. 发现了多少风险代币
4. 切换图表的时间范围
5. 所有钱包中最大的持仓
6. 最新的买入、卖出和新风险
7. 隐私按钮：模糊所有金额
8. 菜单：仪表盘、关注列表、活动、代币检查器

### 3. 关注列表：你所有的钱包

![关注列表：你所有的钱包 - Loupe](../images/loupe-wallet-watchlist.png)

1. 把列表导出为 CSV 文件
2. 导入地址列表
3. 立即刷新所有钱包
4. 添加新地址
5. 钱包卡片：点击查看详情
6. 该钱包中的风险代币数量

### 4. 添加钱包

![添加钱包 - Loupe](../images/loupe-add-wallet-address.png)

1. 粘贴公开地址（以太坊类 0x… 或 Solana）
2. 给它起个名字（可选）
3. 开始追踪：无需连接或签名

### 5. 一次导入多个钱包

![一次导入多个钱包 - Loupe](../images/loupe-import-wallet-addresses-csv.png)

1. 每行粘贴一个地址，名称可选
2. 或选择 CSV / 文本文件
3. 显示找到多少个有效地址
4. 一键全部添加

### 6. 钱包详情：它真正持有什么

![钱包详情：它真正持有什么 - Loupe](../images/loupe-wallet-holdings-scam-token-warnings.png)

1. 返回列表
2. 钱包总价值
3. 风险代币数量
4. 把持仓导出为 CSV
5. 每种代币的安全结论（看起来正常、谨慎、危险）
6. 流动性：交易池里有多少资金支撑该代币

### 7. 代币授权：谁可以花费这个钱包的代币

![代币授权：谁可以花费这个钱包的代币 - Loupe](../images/loupe-token-approvals-checker-revoke.png)

1. 选择网络
2. 检查授权
3. 高风险授权排在最前
4. 用通俗语言说明为什么看起来有风险
5. 看起来正常的授权默认折叠
6. 打开 Revoke.cash，用你自己的钱包撤销授权
7. 一句话说明什么是授权

### 8. 代币检查器：这个代币是骗局吗？

![代币检查器：这个代币是骗局吗？ - Loupe](../images/loupe-token-safety-checker-honeypot.png)

1. 选择网络
2. 粘贴代币合约地址
3. 运行检查
4. 切换到地址检查器
5. 税费和关键事实（99% 的卖出税意味着几乎卖不出去）
6. 用通俗语言列出的发现

### 9. 地址检查器：向这个地址转账安全吗？

![地址检查器：向这个地址转账安全吗？ - Loupe](../images/loupe-scam-address-checker.png)

1. 打开“地址”标签页
2. 粘贴你要转账的地址
3. 运行检查
4. 公开骗局数据库的结论
5. 被举报的原因

### 10. 活动：发生了什么变化

![活动：发生了什么变化 - Loupe](../images/loupe-wallet-activity-feed.png)

1. 筛选：全部、买入、卖出或风险
2. 显示单个钱包或全部
3. 出现了新的风险代币
4. 根据两次刷新之间的余额变化估算

### 11. 设置：语言、数据和提醒

![设置：语言、数据和提醒 - Loupe](../images/loupe-settings-alerts-data-sources.png)

1. 语言（共 10 种）
2. 深色或浅色主题
3. 测试与数据服务器的连接
4. 后台重新读取钱包的频率
5. 桌面通知
6. 保持在托盘运行，提醒才能继续工作

### 12. 锁定、备份和更新

![锁定、备份和更新 - Loupe](../images/loupe-app-lock-backup-updates.png)

1. 闲置后自动锁定应用
2. 移除锁定
3. 保存备份文件
4. 从备份文件恢复
5. 立即检查更新
6. 自动检查更新

### 13. PIN 锁

![PIN 锁 - Loupe](../images/loupe-pin-lock-screen.png)

1. 输入你的 PIN
2. 解锁

### 14. 隐私模式：隐藏余额

![隐私模式：隐藏余额 - Loupe](../images/loupe-privacy-mode-hide-balances.png)

1. 隐藏或显示金额（Ctrl+Shift+H）
2. 金额被模糊
3. 立即锁定（设置了 PIN 时）
4. 持仓也被模糊

### 15. 应用内更新

![应用内更新 - Loupe](../images/loupe-in-app-update-bar.png)

1. 安装新版本（通过签名验证）
2. 稍后

### 16. 10 种语言、从右到左书写支持、浅色和深色主题

阿拉伯语（从右到左）、日语、德语和浅色主题。另外支持：English、Español、Français、Português、Русский、Türkçe 和 简体中文。

<p align="center"><img src="../images/loupe-arabic-rtl-dashboard.png" alt="Loupe Arabic" width="48%"> <img src="../images/loupe-japanese-dashboard.png" alt="Loupe 日本語" width="48%"> <img src="../images/loupe-german-dashboard.png" alt="Loupe Deutsch" width="48%"> <img src="../images/loupe-light-theme-dashboard.png" alt="Loupe Light" width="48%"></p>

## 下载与安装

1. 打开[最新版本](https://github.com/loupebyte/loupe-wallet-tracker/releases/latest)，下载 Windows 安装程序（以 `-setup.exe` 结尾的文件）。
2. 运行它。由于应用较新，尚未获得发布者代码签名，Windows 可能显示“Windows 已保护你的电脑”：选择**更多信息**，然后选择**仍要运行**。
3. 打开 Loupe，点击**添加地址**（或**用示例钱包试试**），粘贴一个公开钱包地址。
4. 之后的新版本会在应用内到达：顶部出现提示条，点击**立即更新**即可。

Windows 是官方构建的版本。macOS 和 Linux 可以从源代码构建（见下文）。

## 隐私与安全

- Loupe 没有账号、没有广告、没有追踪。
- 它从不索要助记词或私钥，也无法转移资金。
- 你关注的地址只会发送给读取所需的公开数据服务（Loupe 服务器、Blockscout、DexScreener、GoPlus、RugCheck 和 Solana RPC）。Loupe 服务器不记录地址日志。
- 钱包列表、设置和 PIN（加扰存储）都保存在你的电脑上。API 密钥绝不会包含在备份中。
- 更新从我们自己的服务器下载，只有数字签名匹配才会安装。

## 常见问题

### Loupe 是什么？

Loupe 是适用于 Windows 的免费、只读加密钱包追踪器和骗局检查器。粘贴公开地址后，它会显示余额、风险代币、代币授权和活动。它从不需要你的助记词。

### 如何检查一个加密代币是不是骗局？

打开**代币检查器**，选择网络，粘贴代币合约地址，点击**检查**。Loupe 会查找蜜罐、极高的买入或卖出税、极小的流动性、全新的交易池、隐藏所有者及其他警示信号，并用通俗语言解释每一项发现。

### 如何查看哪些应用可以花费我的代币（代币授权）？

在关注列表中打开该钱包，使用**授权**卡片。Loupe 会列出被允许转移代币的应用，高风险和无限额的排在最前。要撤销授权，请用你自己的钱包打开 Revoke.cash 链接，因为 Loupe 只能读取。

### 转账前如何检查地址是否安全？

打开**代币检查器**，切换到**地址**标签页，粘贴地址，点击**检查地址**。Loupe 会查询公开的骗局举报数据库。没有出现在名单上并不能证明地址安全。

### 可以不连接钱包、不分享助记词就追踪吗？

可以。Loupe 是纯观察工具：它只需要公开地址，任何人都可以在区块浏览器中查询。

### 支持哪些网络？

Ethereum、Base、Arbitrum、Optimism、Polygon、BNB Chain 和 Solana。它们依赖免费的公开数据服务，因此某个网络偶尔可能变慢或不可用。此时 Loupe 会显示“部分数据无法加载”，而不是给出错误的总额。

### Loupe 免费吗？有广告吗？

免费，没有广告。源代码在本仓库中公开。

### 把钱包地址粘贴到应用里安全吗？

钱包地址在区块链上本来就是公开的。Loupe 只会把它们发送给上述数据服务来读取余额，Loupe 服务器不记录日志。如果你非常在意隐私，请使用 VPN。

## 支持的网络

Ethereum、Base、Arbitrum、Optimism、Polygon、BNB Chain、Solana。

## 重要提示

安全结果来自自动检查和公开数据库（GoPlus、DexScreener、RugCheck、Blockscout），可能有误或滞后，也不构成投资建议。请始终自行研究。

## 从源代码运行

需要 [Node.js](https://nodejs.org) 20 或更高版本、[Rust](https://www.rust-lang.org/tools/install) 和 C++ 构建工具链（Windows：Visual Studio Build Tools）。

```bash
npm install
npm run check        # types, lint and all automatic tests
npm run tauri dev    # opens the app in development mode
npm run tauri build  # builds the installer
```

更多：[docs/UPDATES.md](../UPDATES.md) 说明版本发布和从自己的服务器更新，[docs/SERVER.md](../SERVER.md) 说明可选的只读数据服务器。

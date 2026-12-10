# Digital Twin Brain 3.0 · GitHub Pages 部署版

完整静态网站，已包含运行所需的参考脑网格、纤维束、MRI、分子及转录表达数据。浏览器本地计算，无需服务器后端、API Key、npm 安装或构建步骤。

## 推荐：GitHub Actions 自动部署

1. 解压本包，在 GitHub 新建仓库，名称可用 `digital-twin-brain`，默认分支使用 `main`。GitHub Free 可用公开仓库部署；其他套餐的私有仓库支持情况参见 GitHub 官方说明。
2. 将解压后项目目录**里面的文件和文件夹**提交到仓库根目录。根目录应直接包含 `docs/`、`scripts/` 和 `.github/`，不要再套一层压缩包外层目录，也不要只上传 ZIP。
3. 仓库中打开 **Settings → Pages → Build and deployment → Source → GitHub Actions**。
4. 打开 **Actions → Deploy Digital Twin Brain to GitHub Pages → Run workflow → main → Run workflow**。首次启用后手动运行一次即可；之后推送网页或数据修改到 `main` 会自动部署。
5. 等待工作流成功，在 Settings → Pages 或工作流的部署环境中打开实际生成的网址。

普通项目仓库的示例地址为 `https://你的用户名.github.io/你的仓库名/`。用户名或仓库名不同无需改资源路径。用户/组织主页仓库及自定义域名也使用同一份相对资源路径。

### 如何上传隐藏的 .github 文件夹

`.github/workflows/deploy-pages.yml` 必须提交到仓库，自动部署才会出现。推荐使用 GitHub Desktop，或在当前项目目录执行以下命令。请将示例用户名与仓库名替换为你的实际信息；新建远程仓库时不初始化其他文件，以避免首次推送冲突。

```bash
git init
git add .
git commit -m "Add Digital Twin Brain 3.0 for GitHub Pages"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPOSITORY.git
git push -u origin main
```

只使用网页上传时，如隐藏文件没有上传，可通过仓库 **Add file → Create new file** 创建 `.github/workflows/deploy-pages.yml`，将本包同名文件全文粘贴并提交，再按上述第 3–4 步启用部署。

## 备用：直接从 main /docs 发布

如果不使用 Actions 工作流，也可选择仓库 **Settings → Pages → Source: Deploy from a branch → Branch: main → Folder: /docs → Save**。`docs/.nojekyll` 用于按静态文件原样发布。

两种部署方式任选一种。选择分支发布时，在 Actions 中停用本包的自定义部署工作流，避免同时执行两套发布流程。

## 本地预览

安装 Python 3.9 或更新版本后，在解压后的项目目录运行：

```bash
python3 START.py
```

Windows 可双击 `START_Windows.cmd`，或执行 `py -3 START.py`。默认打开 `http://127.0.0.1:8787/`。端口占用时加 `--port 8788`。本地预览无需科学计算依赖，直接双击 HTML 可能因浏览器限制无法读取数据。

## 包含的文件

| 路径 | 用途 |
| --- | --- |
| `docs/index.html`、`docs/*.js`、`docs/style.css` | 完整网页、可视化和交互源码 |
| `docs/data/` | 全部运行所需参考数据、来源、许可和校验信息 |
| `docs/.nojekyll` | 静态发布标记 |
| `.github/workflows/deploy-pages.yml` | 官方 Pages Actions 部署流程，上传 `docs/` |
| `scripts/check-pages.py` | 无第三方依赖的静态发布检查 |
| `scripts/check-pages-paths.mjs` | 根路径、项目子路径、嵌套路径的真实 HTTP 加载检查 |
| `scripts/check.mjs`、`scripts/check-reference.mjs` | 数值与参考数据检查 |
| `scripts/fetch-reference-data.py`、`scripts/prepare-atlas.py` | 按公开来源重建衍生数据的脚本 |
| `START.py`、平台启动脚本 | 本地预览 |
| `TECHNICAL_NOTES.md` | 数据、坐标、模型边界、重建及致谢说明 |
| `PACKAGE_MANIFEST.json` | 来源版本、移植变更与文件 SHA-256 |

部署只上传 `docs/`；无需上传本地 Python 虚拟环境、上游原始大档案或旧版 Sites 托管配置。该包没有绑定 ChatGPT Sites 的项目 ID，也没有账户凭据。

## 检查与维护

基础静态检查仅需 Python 3.9 或更新版本：

```bash
python3 scripts/check-pages.py
```

可选完整检查需要 Node.js 20 或更新版本，无需 npm 依赖：

```bash
node scripts/check-pages-paths.mjs
node scripts/check.mjs
node scripts/check-reference.mjs
```

修改页面和数据后，提交到 `main` 即可触发 Actions 发布。若使用其他默认分支，需要同步修改工作流中的分支限制；本包默认统一使用 `main`。

## 数据和模型范围

页面包含 MNI152 2009 表面、成对 ICBM2009a T1/T2、HCP842 十类纤维轨迹子集、三类 PET 受体图谱、六位供体的 3,702 条 HTR2A 微阵列测量、人类 SWC 形态和 PDB 6A93 结构参考。

这些参考数据来自不同供体与标准空间。实时动力学、反馈、虚拟刺激、反事实预测和概率反演属于教学模型；未接入的基因组、表观组和代谢组已明确标注。全部运行数据已附带，上游原始大档案可通过所附脚本获取。

请保留 `docs/data/` 中的来源、许可与署名。PET 衍生图谱采用 CC BY-NC-SA 4.0，其他数据遵循各来源许可，详见 `TECHNICAL_NOTES.md` 和 `docs/data/provenance.json`。GitHub Pages 不是原 ChatGPT Sites 私有访问体系，访问方式由 GitHub Pages 设置决定。

## 常见问题

- **只有 README 或 404**：检查发布的是 `docs/`，且 `docs/index.html` 位于正确分支；不要把压缩包外层目录一起嵌套上传。
- **卡在载入图谱**：确认 `docs/data/` 全部上传，文件名大小写保持一致，并使用网址末尾的 `/`；检查工作流是否成功。
- **找不到工作流**：确认 `.github/workflows/deploy-pages.yml` 已提交到 `main`；网页上传可能遗漏隐藏目录。
- **提示无法获取 Pages 站点**：先在 Settings → Pages 启用 GitHub Actions，再在 Actions 手动运行。
- **环境等待审批**：按仓库原有 `github-pages` 环境规则完成审核后发布。

## GitHub 官方说明

- https://docs.github.com/en/get-started/start-your-journey/deploying-your-website-automatically
- https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages
- https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site

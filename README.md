<div align="center">
  <h1>女菩萨 NVPUSA</h1>
  <p><b>本地静态 X 创作者档案与「今天冲哪个？」随机抽选工具</b></p>
  <p>
    <a href="https://github.com/lukaizj/nvpusa/stargazers"><img src="https://img.shields.io/github/stars/lukaizj/nvpusa?style=flat-square&label=Stars&color=4fbf6a&labelColor=111110" alt="GitHub Stars"></a>
    <img src="https://img.shields.io/badge/Creators-1%2C218-4fbf6a?style=flat-square&labelColor=111110" alt="1,218 位创作者">
    <img src="https://img.shields.io/badge/Online-1002%20%E5%9C%A8%E7%BA%BF%20%C2%B7%20264%20%E5%9C%A8%E7%BA%BF%E8%93%9D%E6%A0%87-2a2a28?style=flat-square&labelColor=111110" alt="1002 在线 · 264 在线蓝标">
    <img src="https://img.shields.io/badge/Status-%E5%9C%A8%E7%BA%BF%E5%8F%AF%E7%94%A8-2a2a28?style=flat-square&labelColor=111110" alt="在线可用">
  </p>
  <p>
    <a href="https://lukaizj.github.io/nvpusa/">
      <img src="https://img.shields.io/badge/%E7%AB%8B%E5%8D%B3%E4%BD%93%E9%AA%8C-%E6%89%93%E5%BC%80%E5%9C%A8%E7%BA%BF%E6%A1%A3%E6%A1%88%20%E2%86%97-4fbf6a?style=for-the-badge&labelColor=111110" alt="打开在线档案">
    </a>
  </p>
</div>

<table>
  <tr>
    <th width="70%">桌面端首页</th>
    <th width="30%">手机端抽选结果</th>
  </tr>
  <tr>
    <td align="center"><img src="docs/preview-desktop.png" width="100%" alt="桌面端首页"></td>
    <td align="center"><img src="docs/preview-mobile.png" width="100%" alt="手机端抽选结果"></td>
  </tr>
</table>

## 功能

- **今天冲哪个？**：点一下按钮、按 `R` 或手机摇一摇，随机抽选一位创作者，直达她的 X 主页。
- **按池子筛选**：支持按全部在线、蓝标认证、粉丝量级和关键词缩小抽选范围。
- **换一个 / 回看**：不满意随时重抽，也可以在本次抽过的结果里来回翻看。
- **完整花名册**：收录 1,218 位创作者档案，支持搜索、分类筛选、多种排序和查看详情。
- **离线可用**：全部数据与图片随项目本地保存，无需后端。

## 本地运行

```bash
npm install
npm run dev
npm run build
```

## 数据更新

- **自动**：GitHub Actions 每天北京时间 04:23 运行 `npm run sync:archive`，有变化时自动提交并触发 Pages 部署。
- **手动**：`npm run sync:archive` 后执行 `npm run build`；也可以在 Actions 的「Sync archive snapshot」里点 Run workflow。

## 快捷键

- `/`：聚焦搜索框
- `R`：打开抽选 / 再摇一次
- `Esc`：关闭弹窗

## 免责声明

- **仅作公开索引**：本项目仅对公开可见的创作者基础资料做静态整理、索引与随机展示。头像、封面、昵称与简介等快照素材随项目静态保存，仅用于档案索引展示；不托管视频或其他站外动态内容，也不对跳转后的外部页面内容承担责任。
- **版权归属与移除**：所有头像、封面、昵称与简介的版权及相关权利均归原作者所有。如原作者或权利人认为内容存在侵权或不适，请通过 GitHub Issue 联系，核实后将移除对应条目及本地媒体文件。
- **静态快照说明**：站内展示的关注者数量、认证标识与账号状态均为归档时的静态快照（每日自动同步一次），不代表实时状态，一切以 X 官方页面为准。
- **成年人与合规提示**：本项目仅面向年满 18 周岁的成年人，仅用于个人浏览与技术学习展示，请严格遵守当地法律法规，切勿用于任何违法或不当用途。

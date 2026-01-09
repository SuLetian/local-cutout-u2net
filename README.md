# 本地抠图（U2-Net）

纯前端抠图页面，基于 ONNX Runtime Web。

## 模型文件

`u2net.onnx` 体积约 176MB，不适合直接提交到 GitHub 仓库。你可以选择：

1. 本地使用：把模型放到 `models/u2net.onnx`。
2. GitHub Pages 部署：把模型上传到 GitHub Releases（或其他静态文件托管），然后访问页面时加参数：

```
https://<用户名>.github.io/<仓库名>/?model=模型文件URL
```

## 部署到 GitHub Pages

1. 推送代码到仓库
2. 仓库设置里开启 Pages：`Settings -> Pages -> Branch: main / root`
3. 等待 Pages 构建完成后访问提供的 URL

如果需要更改默认模型地址，可在 `app.js` 里修改 `MODEL_URL`。

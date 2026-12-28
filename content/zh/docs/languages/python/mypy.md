---
title: 使用 mypy
weight: 120
default_lang_commit: 3520383f58d1519e9feee8ef32907c3c0c6b9cde
cSpell:ignore: mypy
---

如果你使用 [mypy](https://mypy-lang.org/)，需要开启
[命名空间包](https://mypy.readthedocs.io/en/stable/command_line.html#cmdoption-mypy-no-namespace-packages)，
否则 `mypy` 无法正确运行。

要开启命名空间包，可以执行以下任一操作：

在项目配置文件中添加以下内容：

```toml
[tool.mypy]
namespace_packages = true
```

或者使用命令行开关：

```shell
mypy --namespace-packages
```

#!/bin/bash
# Pages 部署库同步脚本：仅在有变更时提交，带时间戳，推送后压缩对象
set -e
cd "$(dirname "$0")"

if [[ -z $(git status --porcelain) ]]; then
  echo "没有需要提交的变更。"
  exit 0
fi

git status -s
read -r -p "是否继续提交? [Y/n] " input

case "$input" in
  [yY][eE][sS]|[yY])
    git add -A
    git commit -m "[sunyazhou][update] $(date '+%Y-%m-%d %H:%M:%S')"
    git push origin master
    git gc --prune=now --quiet
    echo "部署同步完成。"
    ;;
  [nN][oO]|[nN])
    echo "中断提交"
    exit 1
    ;;
  *)
    echo "输入错误，已取消"
    exit 1
    ;;
esac
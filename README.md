# 抖音网页版表情包自动化提取器 (Douyin Emoji Scraper)

![merge](assets/merge04.png)

这是一个轻量级的前端自动化脚本，专为抖音网页版聊天界面设计。它能够在浏览器控制台中运行，自动遍历“全部表情”面板，通过模拟交互截获表情的官方命名，并最终将所有表情打包成一个命名整齐的 .zip 文件供用户下载。

## 使用指南

### 第一步：环境准备

- 在浏览器中打开抖音网页版并登录。

- 进入任意一个聊天窗口（确保聊天输入框可见且可以正常输入文字）。

### 第二步：加载表情数据

- 点击输入框旁边的笑脸图标，展开表情选择面板。

> 如果后续操作失败，使用鼠标将表情面板从上到下完整滚动一遍。这一步是为了触发网页的“懒加载（Lazy Loading）”机制，确保所有表情图片的真实 URL 都被加载到网页源码中。

![00](assets/image-0.png)
![01](assets/image.png)

### 第三步：执行脚本

- 按下 F12 键（或右键选择“检查”），打开浏览器的开发者工具。

- 切换到 Console（控制台） 标签页。

- 将本项目提供的完整 [JavaScript](code.js) 代码粘贴进输入框，并按下 Enter 回车键运行。

<details>
<summary>点击展开查看代码</summary>

```JavaScript
const script = document.createElement('script');
script.src = 'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js';
document.head.appendChild(script);

script.onload = async function() {
    console.log("脚本开始执行，请不要操作页面，正在定位表情图片...");
    
    const zip = new JSZip(); 
    const fetchPromises = []; 
    let count = 0;

    const inputBox = document.querySelector('[contenteditable="true"]');
    if (!inputBox) {
        console.error("❌ 找不到聊天输入框，请确保当前页面是聊天界面并且输入框可见，已退出脚本，请打开后再次运行！");
        return;
    }

    const xpath = "//span[text()='全部表情'] | //div[text()='全部表情']";
    const result = document.evaluate(xpath, document, null, XPathResult.FIRST_ORDERED_NODE_TYPE, null);
    const allEmojiHeader = result.singleNodeValue;

    if (!allEmojiHeader) {
        console.error("❌ 找不到“全部表情”表情框，确保当前页面是聊天界面并且输入框可见，已退出脚本，请打开后再次运行！");
        return;
    }

    let currentNode = allEmojiHeader.nextElementSibling;
    const targetItems = [];
    while (currentNode) {
        const img = currentNode.querySelector('img') || (currentNode.tagName === 'IMG' ? currentNode : null);
        if (img) {
            targetItems.push({ container: currentNode, img: img });
        }
        currentNode = currentNode.nextElementSibling;
    }

    console.log(`找到了 ${targetItems.length} 个表情，开始提取名字，请不要移动鼠标...`);

    // 记录点击前输入框里的文字
    let previousText = inputBox.innerText || "";
    const uniqueUrls = new Set();

    // 循环模拟点击每一个表情
    for (let i = 0; i < targetItems.length; i++) {
        const item = targetItems[i];
        const imgUrl = item.img.src;

        // 去重与有效性检查
        if (!imgUrl || !imgUrl.startsWith('http') || uniqueUrls.has(imgUrl)) {
            continue;
        }
        uniqueUrls.add(imgUrl);

        // --- 核心动作：模拟鼠标点击该表情 ---
        item.container.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
        item.container.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, cancelable: true }));
        item.container.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));

        // 停顿 50 毫秒，等网页把名字写入到输入框里
        await new Promise(resolve => setTimeout(resolve, 25));

        // 读取输入框新产生的文字
        const currentText = inputBox.innerText || "";
        let emojiName = `表情_${i + 1}`;

        if (currentText.length > previousText.length) {
            const addedText = currentText.substring(previousText.length);
            // 提取中括号里的字，比如把 "[发呆]" 变成 "发呆"
            const match = addedText.match(/\[(.*?)\]/);
            if (match && match[1]) {
                emojiName = match[1];
            } else {
                emojiName = addedText.replace(/[\[\]\\/*?:"<>|\n]/g, '').trim();
                if (!emojiName) emojiName = `表情_${i + 1}`;
            }
        }
        previousText = currentText;

        const paddedIndex = String(i + 1).padStart(3, '0');
        let fileName = `${paddedIndex}_${emojiName}.png`;
        
        const task = fetch(imgUrl)
            .then(response => response.blob())
            .then(blob => {
                zip.file(fileName, blob); 
                count++;
            })
            .catch(err => console.error(`❌ 获取 ${fileName} 失败:`, err));
        
        fetchPromises.push(task);
    }

    console.log("表情名提取完毕");

    await Promise.all(fetchPromises);
    console.log(`✅ 收集完毕！共抓取到 ${count} 个表情，正在生成压缩包...`);

    // 生成 zip 文件并触发下载
    zip.generateAsync({type:"blob"}).then(function(content) {
        const a = document.createElement('a');
        const url = URL.createObjectURL(content);
        a.href = url;
        a.download = "抖音表情包.zip"; 
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        console.log("🎉 已完成，请到浏览器下载页面确认下载！");
    });
};
```

</details>


> [!CAUTION]
> 此时请勿触碰鼠标和键盘。你会观察到聊天输入框内开始自动快速闪现各种表情名称。

- 等待几秒钟，控制台提示“🎉 已完成”后，浏览器会自动下载名为 抖音表情包.zip 的文件。

![02](assets/image-1.png)

## 核心特性

自动化命名：无需破解复杂的 API，脚本通过模拟真实的鼠标点击事件（mousedown / click），将表情发送至富文本输入框，从而截获形如 [大笑] 的官方名称。

自动排序：导出的图片文件会自动补齐三位序号并结合真实名称，格式完美统一（例如：表情001_大笑.png，表情002_发呆.png）。

高鲁棒性定位策略：彻底摒弃对容易变更的 CSS Hash Class（如 S0Mr8d8A）的依赖。采用 XPath 纯文本锚点定位与 DOM 相对节点遍历，即使抖音前端框架重新编译打包，脚本依然坚挺。

一键打包：动态引入 JSZip 库，在浏览器内存中并行拉取图片并直接生成 ZIP 压缩包，完美避开浏览器下载多个文件时的“弹窗确认地狱”。

## 注意事项

输入框清理：由于脚本是利用聊天输入框来“套取”名字的，运行结束后输入框内会残留一堆表情占位符文字。直接按 Backspace（退格键）或者 Ctrl+A 全选删除即可，不会对你的实际聊天造成影响（因为没有触发发送动作）。

网络延迟：如果部分表情下载失败，通常是因为网络波动导致图片获取超时。控制台会打印出具体失败的文件名，通常重新运行一次即可解决。

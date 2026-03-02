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
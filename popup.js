document.getElementById('unlock').addEventListener('click', async () => {
  const status = document.getElementById('status');
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  try {
    await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['unlock.js'] });
    const [{ result }] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => CopyFree.unlock(document),
    });
    status.textContent =
      `已解除：清除事件处理器 ${result.handlers} 个、限制属性 ${result.attrs} 个、` +
      `恢复输入框粘贴 ${result.inputs} 个。现在可以选中、复制、粘贴、右键了。`;
  } catch (e) {
    status.textContent = '这个页面无法注入（浏览器内部页面或商店页面受系统保护）。';
  }
});

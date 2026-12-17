chrome.action.onClicked.addListener((tab) => {
    if (tab?.id != null) chrome.storage.session.set({ workspaceTabId: tab.id });
    chrome.sidePanel.open({ windowId: tab.windowId });
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.action === 'get_workspace_tab') {
        chrome.storage.session.get('workspaceTabId').then(({ workspaceTabId }) => {
            if (workspaceTabId != null) {
                chrome.tabs.get(workspaceTabId).then(sendResponse).catch(() => sendResponse(null));
            } else sendResponse(null);
        });
        return true;
    }
    if (message.action === 'download_code') {
        chrome.downloads.download({
            url: message.url,
            filename: message.filename,
            saveAs: true // 必ず「保存場所の選択ダイアログ」を表示
        });
    }
});

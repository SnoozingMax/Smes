chrome.action.onClicked.addListener(() => {
  chrome.tabs.create({ url: 'https://smes.myschoolapp.com/max' });
});

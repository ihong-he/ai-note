import { tokenize } from './tokenize.js'

const button = { buttonText: '搜索讲义', buttonAriaLabel: '搜索讲义' }
const appId = process.env.ALGOLIA_APP_ID?.trim()
const apiKey = process.env.ALGOLIA_SEARCH_API_KEY?.trim()
const indexName = process.env.ALGOLIA_INDEX_NAME?.trim() || 'ai-note'

if (Boolean(appId) !== Boolean(apiKey)) throw Error('Incomplete Algolia search configuration')

export const search = appId ? {
  provider: 'algolia',
  options: {
    appId, apiKey, indexName,
    placeholder: '搜索章节、正文或代码',
    searchParameters: { hitsPerPage: 20, distinct: 1 },
    translations: {
      button,
      modal: {
        searchBox: {
          resetButtonTitle: '清空搜索', resetButtonAriaLabel: '清空搜索',
          cancelButtonText: '取消', cancelButtonAriaLabel: '取消搜索'
        },
        startScreen: {
          recentSearchesTitle: '最近搜索', noRecentSearchesText: '暂无搜索记录',
          saveRecentSearchButtonTitle: '收藏', removeRecentSearchButtonTitle: '移除',
          favoriteSearchesTitle: '收藏夹', removeFavoriteSearchButtonTitle: '取消收藏'
        },
        errorScreen: { titleText: '搜索暂时不可用', helpText: '请检查网络连接后重试。' },
        noResultsScreen: {
          noResultsText: '没有找到相关讲义', suggestedQueryText: '试试其他关键词',
          reportMissingResultsText: '认为应该有结果？', reportMissingResultsLinkText: '反馈'
        },
        footer: {
          selectText: '打开', selectKeyAriaLabel: '回车键', navigateText: '切换',
          navigateUpKeyAriaLabel: '向上', navigateDownKeyAriaLabel: '向下',
          closeText: '关闭', closeKeyAriaLabel: '退出键', searchByText: '搜索服务由'
        }
      }
    }
  }
} : {
  provider: 'local',
  options: {
    miniSearch: { options: { tokenize }, searchOptions: { combineWith: 'AND', prefix: true } },
    translations: { button, modal: { noResultsText: '未找到结果', resetButtonTitle: '清空',
      footer: { selectText: '打开', navigateText: '选择', closeText: '关闭' } } }
  }
}

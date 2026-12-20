import { NavigatorScreenParams } from '@react-navigation/native';
import { Article } from '../types/news';

export type MainTabParamList = {
  ReelsFeed: undefined;
  Headlines: undefined;
  Countries: undefined;
  Saved: undefined;
};

export type RootStackParamList = {
  MainTabs: NavigatorScreenParams<MainTabParamList>;
  ArticleDetail: { article: Article };
};

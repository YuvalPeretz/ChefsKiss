import { App as AntdApp, ConfigProvider, type ThemeConfig } from 'antd';
import './App.css';
import ilHE from 'antd/locale/he_IL';
import { useEffect } from 'react';
import Storage from './managers/Storage';
import { createSearchParams, Navigate, Route, Routes, useLocation, useNavigate, useParams } from 'react-router';
import Login from './components/Auth/Login';
import { Spin } from 'antd';
import Landing from './pages/Landing/Landing';
import UserRecipePage from './pages/UserRecipePage/UserRecipePage';
import AuthBootstrap from './components/Auth/AuthBootstrap';
import { RECIPE_VIEW_QUERY_KEY } from './utils/recipeNavigation';

function RedirectRecipesLegacyRecipePath() {
  const { userId, recipeId } = useParams();
  if (!userId || !recipeId) return <Navigate to="/" replace />;
  return (
    <Navigate
      replace
      to={{
        pathname: `/recipesPage/${userId}`,
        search: `?${createSearchParams({ [RECIPE_VIEW_QUERY_KEY]: recipeId }).toString()}`,
      }}
    />
  );
}

/** Warm “Chef’s Kiss” palette: rose primary, soft lilac info, blush surfaces. */
const chefsKissTheme: ThemeConfig = {
  cssVar: true,
  token: {
    colorPrimary: '#ff85c0',
    colorPrimaryHover: '#ff9fce',
    colorPrimaryActive: '#e06ba8',
    colorLink: '#eb5c9c',
    colorLinkHover: '#ff85c0',
    colorLinkActive: '#c44d82',
    colorSuccess: '#73d13d',
    colorWarning: '#faad14',
    colorError: '#ff7875',
    colorInfo: '#b37feb',
    colorBgLayout: '#faf5f9',
    colorBgContainer: '#ffffff',
    colorBgElevated: '#ffffff',
    colorBorder: '#f0d0e0',
    colorSplit: '#f3dce8',
    colorTextHeading: '#4a3040',
    colorText: 'rgba(61, 44, 53, 0.92)',
    colorTextSecondary: 'rgba(61, 44, 53, 0.65)',
    colorTextTertiary: 'rgba(61, 44, 53, 0.45)',
    borderRadius: 10,
    borderRadiusLG: 14,
    borderRadiusSM: 6,
    wireframe: false,
  },
  components: {
    Layout: {
      headerBg: '#ffffff',
      bodyBg: '#faf5f9',
      footerBg: '#faf5f9',
    },
    Button: {
      primaryShadow: '0 2px 0 rgba(255, 133, 192, 0.12)',
    },
    Input: {
      activeBorderColor: '#ff85c0',
      hoverBorderColor: '#ffb3d9',
    },
    Select: {
      optionSelectedBg: '#fff0f6',
    },
    Menu: {
      itemSelectedBg: '#fff0f6',
      itemHoverBg: '#fdf2f8',
    },
    Modal: {
      contentBg: '#ffffff',
      headerBg: '#fffafb',
    },
    List: {
      colorSplit: '#f3dce8',
    },
  },
};

function App() {
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    if (location.pathname.includes('shrek')) {
      Storage.setIsAuthor();
      navigate('/');
    }
  }, [location.pathname, navigate]);

  return (
    <ConfigProvider theme={chefsKissTheme} direction="rtl" locale={ilHE}>
      <AntdApp>
        <AuthBootstrap />
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login />} />
          <Route path="/recipesPage/:userId/:recipeId" element={<RedirectRecipesLegacyRecipePath />} />
          <Route path="/recipesPage/:userId" element={<UserRecipePage />} />
          <Route path="/shrek" element={<Spin tip="טוען הרשאות" fullscreen />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AntdApp>
    </ConfigProvider>
  );
}

export default App;

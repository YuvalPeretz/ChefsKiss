import {
  EyeOutlined,
  HomeOutlined,
  LogoutOutlined,
  MenuOutlined,
  OpenAIOutlined,
  PlusOutlined,
  SearchOutlined,
  UserOutlined,
} from "@ant-design/icons";
import { Button, Drawer, Grid, Input, Layout, Menu, theme } from "antd";
import type { MenuProps } from "antd";
import type { InputRef } from "antd/es/input";
import { useAtom } from "jotai";
import { useCallback, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { currentRecipeAtom, currentStepAtom, isModalVisibleAtom, searchQueryAtom } from "../../atom";
import useUser from "../../hooks/useUser";
import useAuth from "../../hooks/useAuth";
import type { PublicUserProfile } from "../../hooks/usePublicUserProfile";
import Recipes from "../RecipeSaver/Recipes/Recipes";
import EditAddRecipe from "../EditAddRecipe/EditAddRecipe";
import RecipeViewer from "../RecipeViewer/RecipeViewer";
import RecipeAIImportModal from "./RecipeAIImportModal";
import ProfileEditModal from "./ProfileEditModal";
import ChannelProfileHeader from "./ChannelProfileHeader";
import { useOwnerRecipes } from "../../hooks/useOwnerRecipes";
import {
  PREVIEW_AS_VIEWER_QUERY_KEY,
  PREVIEW_AS_VIEWER_VALUE,
} from "../../utils/recipeNavigation";

const { Sider, Content } = Layout;

type OwnerRecipeWorkspaceProps = {
  pageUserId: string;
  profile: PublicUserProfile | null;
  profileLoading?: boolean;
  onProfileSaved: () => void;
};

export default function OwnerRecipeWorkspace({
  pageUserId,
  profile,
  profileLoading = false,
  onProfileSaved,
}: OwnerRecipeWorkspaceProps) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const screens = Grid.useBreakpoint();
  const isDesktopNav = screens.lg === true;

  const { user } = useUser();
  const { firebaseLogout } = useAuth();
  const { token } = theme.useToken();
  const [searchQuery, setSearchQuery] = useAtom(searchQueryAtom);
  const setIsModalVisible = useAtom(isModalVisibleAtom)[1];
  const setCurrentRecipe = useAtom(currentRecipeAtom)[1];
  const setCurrentStep = useAtom(currentStepAtom)[1];

  const searchInputRef = useRef<InputRef>(null);
  const [aiOpen, setAIOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { data: ownerRecipes } = useOwnerRecipes(pageUserId);
  const recipeCount = ownerRecipes?.length ?? 0;

  const contentPadding = isDesktopNav ? token.paddingLG : token.paddingSM;

  const focusSearch = useCallback(() => {
    searchInputRef.current?.focus?.();
  }, []);

  const showAddRecipe = useCallback(() => {
    setCurrentRecipe(null);
    setCurrentStep(0);
    setIsModalVisible(true);
  }, [setCurrentRecipe, setCurrentStep, setIsModalVisible]);

  const openViewerPreview = useCallback(() => {
    const next = new URLSearchParams(searchParams);
    next.set(PREVIEW_AS_VIEWER_QUERY_KEY, PREVIEW_AS_VIEWER_VALUE);
    navigate({ pathname: `/recipesPage/${pageUserId}`, search: next.toString() });
  }, [navigate, pageUserId, searchParams]);

  const menuItems: MenuProps["items"] = [
    {
      key: "search",
      icon: <SearchOutlined />,
      label: "חיפוש",
    },
    {
      key: "add",
      icon: <PlusOutlined />,
      label: "הוסף מתכון",
    },
    {
      key: "profile",
      icon: <UserOutlined />,
      label: "ערוך פרופיל",
    },
    {
      key: "preview",
      icon: <EyeOutlined />,
      label: "צפה כצופה",
    },
    ...(user?.roles?.includes("AI")
      ? [
          {
            key: "ai",
            icon: <OpenAIOutlined />,
            label: "מתכון עם AI",
          } as const,
        ]
      : []),
    { type: "divider" },
    {
      key: "home",
      icon: <HomeOutlined />,
      label: "דף הבית",
    },
    {
      key: "logout",
      icon: <LogoutOutlined />,
      label: "התנתק",
      danger: true,
    },
  ];

  const onMenuClick: MenuProps["onClick"] = ({ key }) => {
    setMobileMenuOpen(false);
    switch (key) {
      case "search":
        focusSearch();
        break;
      case "add":
        showAddRecipe();
        break;
      case "profile":
        setProfileOpen(true);
        break;
      case "preview":
        openViewerPreview();
        break;
      case "ai":
        setAIOpen(true);
        break;
      case "home":
        navigate("/");
        break;
      case "logout":
        firebaseLogout();
        break;
      default:
        break;
    }
  };

  const sideMenu = (
    <Menu
      mode="inline"
      selectable={false}
      items={menuItems}
      onClick={onMenuClick}
      style={{ border: "none", height: "100%" }}
    />
  );

  return (
    <Layout style={{ minHeight: "100dvh" }}>
      {isDesktopNav ? (
        <Sider
          breakpoint="lg"
          collapsedWidth={64}
          width={220}
          style={{
            background: token.colorBgContainer,
            borderInlineEnd: `${token.lineWidth}px ${token.lineType} ${token.colorSplit}`,
          }}
        >
          {sideMenu}
        </Sider>
      ) : null}
      <Layout style={{ minWidth: 0, flex: 1 }}>
        <Content
          style={{
            overflowY: "auto",
            minHeight: "100dvh",
            background: token.colorBgLayout,
            padding: contentPadding,
            minWidth: 0,
          }}
        >
          {!isDesktopNav ? (
            <div style={{ marginBottom: token.marginSM, display: "flex", justifyContent: "flex-start" }}>
              <Button
                type="default"
                icon={<MenuOutlined />}
                onClick={() => setMobileMenuOpen(true)}
                aria-label="פתח תפריט"
              >
                תפריט
              </Button>
            </div>
          ) : null}
          <ChannelProfileHeader
            pageUserId={pageUserId}
            profile={profile}
            profileLoading={profileLoading}
            recipeCount={recipeCount}
            compact
          />
          <Input
            ref={searchInputRef}
            allowClear
            prefix={<SearchOutlined style={{ color: token.colorTextTertiary }} />}
            placeholder="סינון מתכונים לפי שם או תגית..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{ width: "100%", maxWidth: isDesktopNav ? 480 : undefined, marginBottom: token.marginMD }}
          />
          <Recipes ownerId={pageUserId} canEdit />
        </Content>
      </Layout>
      {!isDesktopNav ? (
        <Drawer
          title="ניהול העמוד"
          placement="right"
          width={280}
          open={mobileMenuOpen}
          onClose={() => setMobileMenuOpen(false)}
          styles={{ body: { padding: 0 } }}
        >
          {sideMenu}
        </Drawer>
      ) : null}
      <EditAddRecipe ownerId={pageUserId} />
      <RecipeViewer />
      <RecipeAIImportModal open={aiOpen} onClose={() => setAIOpen(false)} />
      <ProfileEditModal
        open={profileOpen}
        onClose={() => setProfileOpen(false)}
        ownerId={pageUserId}
        initialProfile={profile}
        onSaved={onProfileSaved}
      />
    </Layout>
  );
}

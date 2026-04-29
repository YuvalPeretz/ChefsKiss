import { HomeOutlined } from "@ant-design/icons";
import { Alert, Button, Flex, Input, Layout, Space, theme } from "antd";
import { useAtom } from "jotai";
import { useNavigate, useSearchParams } from "react-router";
import { searchQueryAtom } from "../../atom";
import useUser from "../../hooks/useUser";
import useAuth from "../../hooks/useAuth";
import type { PublicUserProfile } from "../../hooks/usePublicUserProfile";
import {
  PREVIEW_AS_VIEWER_QUERY_KEY,
} from "../../utils/recipeNavigation";
import Recipes from "../RecipeSaver/Recipes/Recipes";
import { useOwnerRecipes } from "../../hooks/useOwnerRecipes";
import ChannelProfileHeader from "./ChannelProfileHeader";

const { Content } = Layout;

type ViewerChannelLayoutProps = {
  pageUserId: string;
  profile: PublicUserProfile | null;
  profileLoading: boolean;
  /** Owner previewing public layout — show bar to return to management. */
  showExitPreviewBar?: boolean;
};

export default function ViewerChannelLayout({
  pageUserId,
  profile,
  profileLoading,
  showExitPreviewBar = false,
}: ViewerChannelLayoutProps) {
  const navigate = useNavigate();
  const [, setSearchParams] = useSearchParams();
  const { user } = useUser();
  const { firebaseLogout } = useAuth();
  const { token } = theme.useToken();
  const [searchQuery, setSearchQuery] = useAtom(searchQueryAtom);
  const { data: ownerRecipes } = useOwnerRecipes(pageUserId);

  const recipeCount = ownerRecipes?.length ?? 0;

  const exitOwnerPreview = () => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.delete(PREVIEW_AS_VIEWER_QUERY_KEY);
        return next;
      },
      { replace: true }
    );
  };

  return (
    <Layout style={{ minHeight: "100vh", background: token.colorBgLayout }}>
      <Flex
        align="center"
        justify="space-between"
        style={{
          paddingInline: token.paddingLG,
          paddingBlock: token.paddingMD,
          borderBottom: `${token.lineWidth}px ${token.lineType} ${token.colorSplit}`,
          background: token.colorBgContainer,
        }}
      >
        <Button type="text" icon={<HomeOutlined />} onClick={() => navigate("/")} style={{ gap: token.marginXS }}>
          Chef&apos;s Kiss
        </Button>
        <Space>
          {user ? (
            <>
              <Button type="default" onClick={() => navigate(`/recipesPage/${user.uuid}`)}>
                למתכונים שלי
              </Button>
              <Button onClick={() => firebaseLogout()}>התנתק</Button>
            </>
          ) : (
            <Button type="primary" onClick={() => navigate("/login")}>
              התחבר
            </Button>
          )}
        </Space>
      </Flex>

      <Content style={{ maxWidth: 960, margin: "0 auto", width: "100%", padding: token.paddingLG }}>
        {showExitPreviewBar ? (
          <Alert
            type="info"
            showIcon
            message="מצב תצוגה כצופה"
            description="כך רואים מבקרים את העמוד. לעריכה חזרו לתצוגת הניהול."
            action={
              <Button type="primary" size="small" onClick={exitOwnerPreview}>
                חזור לניהול
              </Button>
            }
            style={{ marginBottom: token.marginLG }}
          />
        ) : null}
        <ChannelProfileHeader
          pageUserId={pageUserId}
          profile={profile}
          profileLoading={profileLoading}
          recipeCount={recipeCount}
        />

        <Input.Search
          size="large"
          allowClear
          placeholder={`חיפוש במתכונים של ${profile?.displayName?.trim() || "המשתמש"}...`}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          style={{
            marginBottom: token.marginLG,
            maxWidth: 640,
            display: "block",
          }}
          enterButton
        />

        <Recipes ownerId={pageUserId} canEdit={false} viewerEmptyCopy />
      </Content>
    </Layout>
  );
}

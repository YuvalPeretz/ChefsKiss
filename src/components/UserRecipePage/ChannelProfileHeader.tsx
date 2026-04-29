import { GlobalOutlined, UserOutlined } from "@ant-design/icons";
import { Avatar, Flex, Space, Spin, Tag, Typography, theme } from "antd";
import type { PublicUserProfile } from "../../hooks/usePublicUserProfile";

type ChannelProfileHeaderProps = {
  pageUserId: string;
  profile: PublicUserProfile | null;
  profileLoading: boolean;
  recipeCount?: number;
  /** Tighter layout for owner workspace. */
  compact?: boolean;
};

export default function ChannelProfileHeader({
  pageUserId,
  profile,
  profileLoading,
  recipeCount,
  compact = false,
}: ChannelProfileHeaderProps) {
  const { token } = theme.useToken();
  const displayTitle = profile?.displayName?.trim() || pageUserId;
  const avatarSize = compact ? 56 : 72;

  return (
    <Flex align="flex-start" gap={token.marginLG} wrap="wrap" style={{ marginBottom: token.marginLG }}>
      <Avatar
        size={avatarSize}
        icon={<UserOutlined />}
        src={profile?.avatarUrl || undefined}
        style={{ flexShrink: 0 }}
      />
      <Flex vertical gap={token.marginXXS} style={{ minWidth: 0, flex: 1 }}>
        {profileLoading ? (
          <Spin />
        ) : (
          <>
            <Typography.Title
              level={compact ? 4 : 2}
              style={{ margin: 0, wordBreak: "break-word", overflowWrap: "anywhere" }}
            >
              {displayTitle}
            </Typography.Title>
            {profile?.tagline ? (
              <Typography.Text type="secondary" style={{ fontSize: compact ? token.fontSize : token.fontSizeLG }}>
                {profile.tagline}
              </Typography.Text>
            ) : null}
            {recipeCount !== undefined ? (
              <Typography.Text type="secondary">
                {recipeCount} {recipeCount === 1 ? "מתכון" : "מתכונים"}
              </Typography.Text>
            ) : null}
            {profile?.focusTags && profile.focusTags.length > 0 ? (
              <Space size={[token.marginXXS, token.marginXXS]} wrap style={{ marginTop: token.marginXXS }}>
                {profile.focusTags.map((t) => (
                  <Tag key={t}>{t}</Tag>
                ))}
              </Space>
            ) : null}
            {profile?.about ? (
              <Typography.Paragraph
                type="secondary"
                style={{ marginBottom: 0, marginTop: token.marginXS, whiteSpace: "pre-wrap" }}
                ellipsis={compact ? { rows: 2, expandable: true, symbol: "עוד" } : { rows: 4, expandable: true, symbol: "עוד" }}
              >
                {profile.about}
              </Typography.Paragraph>
            ) : null}
            {profile?.websiteUrl || (profile?.socialLinks && profile.socialLinks.length > 0) ? (
              <Space wrap size="small" style={{ marginTop: token.marginSM }}>
                {profile.websiteUrl ? (
                  <Typography.Link href={profile.websiteUrl} target="_blank" rel="noopener noreferrer">
                    <GlobalOutlined /> אתר
                  </Typography.Link>
                ) : null}
                {(profile.socialLinks || []).map((link) => (
                  <Typography.Link key={link.url} href={link.url} target="_blank" rel="noopener noreferrer">
                    {link.label}
                  </Typography.Link>
                ))}
              </Space>
            ) : null}
          </>
        )}
      </Flex>
    </Flex>
  );
}

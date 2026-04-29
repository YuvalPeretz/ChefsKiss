import { SearchOutlined, UserOutlined } from '@ant-design/icons';
import { Button, Flex, Input, List, Tag, Typography, theme } from 'antd';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { searchRecipesByNamePrefix } from '../../api/recipesFirestore';
import { searchUsersByProfilePrefix, type UserSearchResult } from '../../api/usersFirestore';
import useDB from '../../hooks/useDB';
import { queryKeys } from '../../lib/queryKeys';
import { recipesPageWithViewRecipe } from '../../utils/recipeNavigation';
import type { Recipe } from '../../utils/types';
import useUser from '../../hooks/useUser';
import { IoFastFood } from 'react-icons/io5';

type LandingRecipeHit = {
  id: string;
  ownerId: string;
  name: string;
  pictureUrl?: string;
  tags: string[];
  prepTime?: number;
  cookTime?: number;
  servings?: number;
  ingredientCount: number;
  stepCount: number;
};

type MergedSearchItem = {
  key: string;
  kind: 'recipe' | 'user';
  label: string;
  badge: string;
  /** e.g. times, counts, or short helper text. */
  detailLine?: string;
  /** Recipe tag chips (subset). */
  tagPreview?: string[];
  onClick: () => void;
  thumbnailUrl?: string;
};

const RESULT_THUMB_PX = 48;

function formatRecipeDetailLine(r: LandingRecipeHit): string {
  const parts: string[] = [];
  parts.push(`מצרכים: ${r.ingredientCount}`);
  parts.push(`צעדים: ${r.stepCount}`);
  if (r.prepTime != null) parts.push(`הכנה: ${r.prepTime} דק׳`);
  if (r.cookTime != null) parts.push(`בישול: ${r.cookTime} דק׳`);
  if (r.servings != null) parts.push(`${r.servings} מנות`);
  return parts.join(' · ');
}

export default function Landing() {
  const navigate = useNavigate();
  const db = useDB();
  const { user } = useUser();
  const { token } = theme.useToken();
  const [query, setQuery] = useState('');

  const trimmed = useMemo(() => query.trim(), [query]);
  const [debounced, setDebounced] = useState('');
  useEffect(() => {
    const t = window.setTimeout(() => setDebounced(trimmed), 250);
    return () => window.clearTimeout(t);
  }, [trimmed]);

  const recipeQuery = useQuery({
    queryKey: queryKeys.recipeSearch(debounced, 5),
    queryFn: () => searchRecipesByNamePrefix(db, debounced, 5),
    enabled: debounced.length > 0,
    staleTime: 0,
    placeholderData: (previousData: Recipe[] | undefined) => previousData,
  });

  const userQuery = useQuery({
    queryKey: queryKeys.userSearch(debounced, 5),
    queryFn: () => searchUsersByProfilePrefix(db, debounced, 5),
    enabled: debounced.length > 0,
    staleTime: 0,
    placeholderData: (previousData: UserSearchResult[] | undefined) => previousData,
  });

  const recipeResults = useMemo((): LandingRecipeHit[] => {
    const recipes: Recipe[] | undefined = recipeQuery.data;
    if (!recipes) return [];
    return recipes
      .filter((r: Recipe) => !!r.ownerId)
      .map((r: Recipe) => ({
        id: r.id,
        ownerId: r.ownerId!,
        name: r.name,
        pictureUrl:
          typeof r.pictureUrl === 'string' && r.pictureUrl.length > 0 ? r.pictureUrl : undefined,
        tags: Array.isArray(r.tags) ? r.tags.filter((t: unknown): t is string => typeof t === 'string') : [],
        prepTime: r.prepTime,
        cookTime: r.cookTime,
        servings: r.servings,
        ingredientCount: r.ingredients?.length ?? 0,
        stepCount: r.steps?.length ?? 0,
      }));
  }, [recipeQuery.data]);

  const userResults = useMemo((): UserSearchResult[] => userQuery.data ?? [], [userQuery.data]);

  const searchBarWidth = token.screenSM;
  const searchHeight = token.controlHeightLG + token.paddingSM;

  const mergedTop5 = useMemo(() => {
    const items: MergedSearchItem[] = [];

    const takeRecipes = recipeResults.slice(0, 3);
    const takeUsers = userResults.slice(0, 2);

    takeRecipes.forEach(r => {
      items.push({
        key: `recipe:${r.id}`,
        kind: 'recipe',
        label: r.name,
        badge: 'מתכון',
        detailLine: formatRecipeDetailLine(r),
        tagPreview: r.tags.length ? r.tags.slice(0, 4) : undefined,
        onClick: () => navigate(recipesPageWithViewRecipe(r.ownerId, r.id)),
        thumbnailUrl: r.pictureUrl,
      });
    });

    takeUsers.forEach(u => {
      items.push({
        key: `user:${u.uid}`,
        kind: 'user',
        label: u.displayName || u.uid,
        badge: 'משתמש',
        detailLine: u.displayName ? undefined : `מזהה: ${u.uid.slice(0, 8)}…`,
        onClick: () => navigate(`/recipesPage/${u.uid}`),
      });
    });

    if (items.length < 5) {
      const remainingRecipes = recipeResults.slice(takeRecipes.length);
      const remainingUsers = userResults.slice(takeUsers.length);

      while (items.length < 5 && (remainingRecipes.length || remainingUsers.length)) {
        const nextRecipe = remainingRecipes.shift();
        if (nextRecipe) {
          items.push({
            key: `recipe:${nextRecipe.id}`,
            kind: 'recipe',
            label: nextRecipe.name,
            badge: 'מתכון',
            detailLine: formatRecipeDetailLine(nextRecipe),
            tagPreview: nextRecipe.tags.length ? nextRecipe.tags.slice(0, 4) : undefined,
            onClick: () => navigate(recipesPageWithViewRecipe(nextRecipe.ownerId, nextRecipe.id)),
            thumbnailUrl: nextRecipe.pictureUrl,
          });
          continue;
        }

        const nextUser = remainingUsers.shift();
        if (nextUser) {
          items.push({
            key: `user:${nextUser.uid}`,
            kind: 'user',
            label: nextUser.displayName || nextUser.uid,
            badge: 'משתמש',
            detailLine: nextUser.displayName ? undefined : `מזהה: ${nextUser.uid.slice(0, 8)}…`,
            onClick: () => navigate(`/recipesPage/${nextUser.uid}`),
          });
        }
      }
    }

    return items.slice(0, 5);
  }, [navigate, recipeResults, userResults]);

  const openFirstResult = () => {
    const first = mergedTop5[0];
    if (first) first.onClick();
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        background: token.colorBgLayout,
      }}
    >
      <Flex
        justify="space-between"
        align="center"
        style={{
          paddingInline: token.paddingLG,
          paddingBlock: token.paddingMD,
        }}
      >
        <Flex align="center" gap={token.marginSM} aria-hidden>
          <img
            src="/icon.png"
            alt=""
            width={40}
            height={40}
            style={{ objectFit: 'contain', display: 'block' }}
          />
        </Flex>
        <Flex gap={token.marginSM}>
          {user ? (
            <Button type="text" onClick={() => navigate(`/recipesPage/${user.uuid}`)}>
              המתכונים שלי
            </Button>
          ) : (
            <Button type="link" onClick={() => navigate('/login')}>
              התחבר
            </Button>
          )}
        </Flex>
      </Flex>

      <Flex
        vertical
        align="center"
        justify="center"
        style={{
          paddingInline: token.paddingLG,
          paddingBlock: token.paddingXL * 2,
          marginTop: token.marginXL * -1,
        }}
      >
        <img
          src="/icon.png"
          alt="Chef's Kiss"
          width={'100vw'}
          height={'100%'}
          style={{
            objectFit: 'contain',
            display: 'block',
            marginBottom: token.marginMD,
          }}
        />
        <Typography.Title
          level={1}
          style={{
            margin: 0,
            marginBottom: token.marginXS,
            fontWeight: 400,
            fontSize: token.fontSizeHeading1,
            letterSpacing: token.marginXXS / 4,
            color: token.colorTextHeading,
          }}
        >
          Chef&apos;s Kiss
        </Typography.Title>
        <Typography.Text
          type="secondary"
          style={{
            marginBottom: token.marginLG + token.marginSM,
            fontSize: token.fontSizeLG,
          }}
        >
          חיפוש מתכונים ומשתמשים
        </Typography.Text>

        <div style={{ width: '100%', maxWidth: searchBarWidth }}>
          <Input
            allowClear
            size="large"
            placeholder="חפש מתכון או משתמש..."
            value={query}
            onChange={e => setQuery(e.target.value)}
            onPressEnter={openFirstResult}
            prefix={
              <SearchOutlined
                style={{ color: token.colorTextTertiary, fontSize: token.fontSizeLG }}
              />
            }
            style={{
              width: '100%',
              height: searchHeight,
              fontSize: token.fontSizeLG,
              borderRadius: token.borderRadiusLG * 3,
              paddingInline: token.paddingMD,
              boxShadow: token.boxShadowSecondary,
              background: token.colorBgContainer,
            }}
          />

          {trimmed && mergedTop5.length > 0 && (
            <div
              style={{
                marginTop: token.marginSM,
                background: token.colorBgContainer,
                borderRadius: token.borderRadiusLG,
                boxShadow: token.boxShadowSecondary,
                overflow: 'hidden',
                border: `${token.lineWidth}px ${token.lineType} ${token.colorSplit}`,
              }}
            >
              <List
                size="small"
                split={false}
                dataSource={mergedTop5}
                renderItem={(item, index) => (
                  <List.Item
                    onClick={item.onClick}
                    style={{
                      cursor: 'pointer',
                      paddingBlock: token.paddingSM,
                      paddingInline: token.paddingMD,
                      borderBlockEnd:
                        index < mergedTop5.length - 1
                          ? `${token.lineWidth}px ${token.lineType} ${token.colorSplit}`
                          : undefined,
                    }}
                    onMouseEnter={e => {
                      (e.currentTarget as HTMLElement).style.background = token.colorFillAlter;
                    }}
                    onMouseLeave={e => {
                      (e.currentTarget as HTMLElement).style.background = 'transparent';
                    }}
                  >
                    <List.Item.Meta
                      avatar={
                        item.thumbnailUrl ? (
                          <img
                            src={item.thumbnailUrl}
                            alt=""
                            width={RESULT_THUMB_PX}
                            height={RESULT_THUMB_PX}
                            style={{
                              objectFit: 'cover',
                              borderRadius: token.borderRadiusLG,
                              display: 'block',
                            }}
                          />
                        ) : (
                          <Flex
                            align="center"
                            justify="center"
                            style={{
                              width: RESULT_THUMB_PX,
                              height: RESULT_THUMB_PX,
                              borderRadius: token.borderRadiusLG,
                              background: token.colorFillAlter,
                              flexShrink: 0,
                              color: token.colorPrimary,
                            }}
                          >
                            {item.kind === 'recipe' ? (
                              <IoFastFood style={{ fontSize: 28 }} aria-hidden />
                            ) : (
                              <UserOutlined style={{ fontSize: 22 }} aria-hidden />
                            )}
                          </Flex>
                        )
                      }
                      title={
                        <Typography.Text strong style={{ fontSize: token.fontSize }}>
                          {item.label}
                        </Typography.Text>
                      }
                      description={
                        <Flex vertical gap={token.marginXXS} style={{ marginTop: token.marginXXS }}>
                          <Flex align="center" gap={token.marginXS} wrap="wrap">
                            <Tag
                              color={item.kind === 'recipe' ? 'magenta' : 'geekblue'}
                              style={{ marginInlineEnd: 0 }}
                            >
                              {item.badge}
                            </Tag>
                            {item.detailLine ? (
                              <Typography.Text
                                type="secondary"
                                style={{ fontSize: token.fontSizeSM, lineHeight: token.lineHeightSM }}
                              >
                                {item.detailLine}
                              </Typography.Text>
                            ) : null}
                          </Flex>
                          {item.tagPreview && item.tagPreview.length > 0 ? (
                            <Flex gap={token.marginXXS} wrap="wrap">
                              {item.tagPreview.map(t => (
                                <Tag key={t} style={{ margin: 0 }}>
                                  {t}
                                </Tag>
                              ))}
                            </Flex>
                          ) : null}
                        </Flex>
                      }
                    />
                  </List.Item>
                )}
              />
            </div>
          )}

          {trimmed && mergedTop5.length === 0 && (
            <Typography.Text
              type="secondary"
              style={{
                display: 'block',
                marginTop: token.marginMD,
                textAlign: 'center',
                fontSize: token.fontSize,
              }}
            >
              אין תוצאות — נסו מילה אחרת
            </Typography.Text>
          )}
        </div>
      </Flex>
    </div>
  );
}

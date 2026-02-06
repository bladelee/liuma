/**
 * 微信登录 Provider
 * 从 LobeChat 借鉴：微信 OAuth 实现
 *
 * 文档：
 * - https://developers.weixin.qq.com/doc/oplatform/Website_App/WeChat_Login/Wechat_Login.html
 */

const WECHAT_AUTHORIZATION_URL = 'https://open.weixin.qq.com/connect/qrconnect';
const WECHAT_TOKEN_URL = 'https://api.weixin.qq.com/sns/oauth2/access_token';
const WECHAT_USERINFO_URL = 'https://api.weixin.qq.com/sns/userinfo';

type WeChatTokenResponse = {
  access_token?: string;
  errcode?: number;
  errmsg?: string;
  expires_in?: number;
  openid?: string;
  refresh_token?: string;
  scope?: string;
  unionid?: string;
};

type WeChatUserInfo = {
  openid: string;
  nickname: string;
  sex: number;
  province: string;
  city: string;
  country: string;
  headimgurl: string;
  privilege: string[];
  unionid?: string;
};

/**
 * 微信 OAuth Provider 配置
 */
export const wechatProvider = {
  id: 'wechat',
  name: 'WeChat',
  type: 'oauth' as const,

  /**
   * 创建授权 URL
   */
  async createAuthorizationURL(options: {
    state: string;
    scopes: string[];
    redirectURI: string;
  }) {
    const appId = process.env.WECHAT_APP_ID;
    if (!appId) {
      throw new Error('WECHAT_APP_ID is not defined');
    }

    const params = new URLSearchParams({
      appid: appId,
      redirect_uri: options.redirectURI,
      response_type: 'code',
      scope: options.scopes.join(' '),
      state: options.state,
    });

    return `${WECHAT_AUTHORIZATION_URL}?${params.toString()}`;
  },

  /**
   * 验证授权码
   */
  async validateAuthorizationCode({ code }: { code: string }) {
    const appId = process.env.WECHAT_APP_ID;
    const appSecret = process.env.WECHAT_APP_SECRET;

    if (!appId || !appSecret) {
      throw new Error('WECHAT_APP_ID and WECHAT_APP_SECRET must be defined');
    }

    const params = new URLSearchParams({
      appid: appId,
      secret: appSecret,
      code: code,
      grant_type: 'authorization_code',
    });

    const response = await fetch(`${WECHAT_TOKEN_URL}?${params.toString()}`);
    const data = (await response.json()) as WeChatTokenResponse;

    if (!response.ok || data.errcode) {
      throw new Error(data.errmsg ?? 'Failed to fetch WeChat OAuth token');
    }

    if (!data.access_token || !data.openid) {
      throw new Error('WeChat token response is missing required fields');
    }

    return {
      accessToken: data.access_token,
      refreshToken: data.refresh_token,
      expiresIn: data.expires_in,
      tokenType: 'Bearer' as const,
      profileId: data.unionid || data.openid,
      raw: data,
    };
  },

  /**
   * 获取用户信息
   */
  async getUserInfo({ accessToken, profileId }: {
    accessToken: string;
    profileId: string;
  }) {
    const params = new URLSearchParams({
      access_token: accessToken,
      openid: profileId,
      lang: 'zh_CN',
    });

    const response = await fetch(`${WECHAT_USERINFO_URL}?${params.toString()}`);
    if (!response.ok) {
      return null;
    }

    const profile = await response.json() as WeChatUserInfo;

    // 生成合成邮箱（Better Auth 需要 email 字段）
    const syntheticEmail = `${profileId}@wechat.muniu`;

    return {
      id: profileId,
      email: syntheticEmail,
      name: profile.nickname || profileId,
      image: profile.headimgurl,
      emailVerified: false,
    };
  },
};

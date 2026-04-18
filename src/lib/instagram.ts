export interface InstagramPost {
  id: string;
  url: string;
  permalink: string;
  caption: string;
}

export async function getInstagramPosts(limit = 6): Promise<InstagramPost[]> {
  const token = process.env.INSTAGRAM_ACCESS_TOKEN;
  const userId = process.env.INSTAGRAM_USER_ID;

  if (!token || !userId) return [];

  try {
    // Fetch more than needed so we can filter out videos without thumbnails
    const res = await fetch(
      `https://graph.instagram.com/${userId}/media` +
        `?fields=id,media_url,permalink,thumbnail_url,media_type,caption` +
        `&access_token=${token}` +
        `&limit=${limit * 2}`,
      { next: { revalidate: 3600 } } // cache for 1 hour
    );

    if (!res.ok) return [];

    const data: { data: Record<string, string>[] } = await res.json();

    return data.data
      .filter(
        (post) =>
          post.media_type === "IMAGE" ||
          post.media_type === "CAROUSEL_ALBUM" ||
          (post.media_type === "VIDEO" && post.thumbnail_url)
      )
      .slice(0, limit)
      .map((post) => ({
        id: post.id,
        url: post.media_type === "VIDEO" ? post.thumbnail_url : post.media_url,
        permalink: post.permalink,
        caption: post.caption?.split("\n")[0]?.slice(0, 80) ?? "",
      }));
  } catch {
    return [];
  }
}

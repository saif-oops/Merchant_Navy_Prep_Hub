import type { Metadata } from "next";
import { PostCard } from "@/components/cards/cards";
import { Container, PageHero } from "@/components/ui/primitives";
import { getPosts } from "@/lib/data";

export const metadata: Metadata = {
  title: "Blog",
  description: "Guides for Merchant Navy aspirants: how to join, which course to choose and how to prepare.",
};

export default async function BlogPage() {
  const posts = await getPosts();
  return (
    <>
      <PageHero title="Merchant Navy guides" intro="Plain-language guides for students and parents." />
      <Container className="py-16">
        <div className="grid gap-4 md:grid-cols-3">
          {posts.map((post) => (
            <PostCard key={post.slug} post={post} />
          ))}
        </div>
      </Container>
    </>
  );
}

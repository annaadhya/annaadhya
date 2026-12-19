"use client";
/** /blog/new — create a Journal article. */
import { ArticleEditor } from "@/components/blog/article-editor";

export default function NewArticleRoute() {
  return <ArticleEditor mode="create" />;
}

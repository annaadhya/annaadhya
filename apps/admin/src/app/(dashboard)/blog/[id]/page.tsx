"use client";
/** /blog/[id] — edit a Journal article. */
import { useParams } from "next/navigation";
import { ArticleEditor } from "@/components/blog/article-editor";

export default function EditArticleRoute() {
  const params = useParams<{ id: string }>();
  const id = typeof params?.id === "string" ? params.id : "";
  return <ArticleEditor mode="edit" articleId={id} />;
}

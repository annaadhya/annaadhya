/** Blog controllers — public journal read surface + admin management.
 *  Admin routes are permission-checked (`blog:read` / `blog:write`) and audited;
 *  public routes expose only published (or due-scheduled) articles through
 *  whitelisted projections. */
import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import {
  blogArticleStatusSchema,
  blogArticleUpsertSchema,
  blogCategoryUpsertSchema,
  type AuthPrincipal,
  type BlogArticleStatusDto,
  type BlogArticleUpsertDto,
  type BlogCategoryUpsertDto,
  type BlogStatus,
} from "@annaadhya/contracts";
import { CurrentUser, Protected, Public, RequirePermissions } from "../../common/auth/guards";
import { ZodValidationPipe } from "../../common/validation/zod.pipe";
import { AuditService } from "../audit/audit.service";
import { BlogService } from "./blog.service";

@ApiTags("blog")
@Controller("blog")
export class PublicBlogController {
  constructor(private readonly blog: BlogService) {}

  /** One roundtrip for the journal homepage (featured + latest + popular + categories). */
  @Public()
  @Get("home")
  async home() {
    return this.blog.homeData();
  }

  /** Published articles — search/category/tag/sort/page for the journal index. */
  @Public()
  @Get("posts")
  async posts(
    @Query("search") search?: string,
    @Query("category") categorySlug?: string,
    @Query("tag") tag?: string,
    @Query("sort") sortParam?: string,
    @Query("page") page?: string,
    @Query("pageSize") pageSize?: string,
  ) {
    const sort = sortParam === "oldest" || sortParam === "popular" ? sortParam : "newest";
    return this.blog.listPublicPosts({
      search,
      categorySlug,
      tag,
      sort,
      page: page ? Number.parseInt(page, 10) || 1 : 1,
      pageSize: pageSize ? Number.parseInt(pageSize, 10) || undefined : undefined,
    });
  }

  @Public()
  @Get("categories")
  async categories() {
    return this.blog.listPublicCategories();
  }

  /** Full article with related + prev/next. Drafts and future-scheduled posts 404. */
  @Public()
  @Get("posts/:slug")
  async post(@Param("slug") slug: string) {
    return this.blog.getPublicArticle(slug);
  }

  /** View ping from the article page (public, increments the read counter). */
  @Public()
  @Post("posts/:slug/view")
  async recordView(@Param("slug") slug: string) {
    return this.blog.recordView(slug);
  }
}

@ApiTags("admin-blog")
@Controller("admin/blog")
export class AdminBlogController {
  constructor(
    private readonly blog: BlogService,
    private readonly audit: AuditService,
  ) {}

  /* ------------------------------- dashboard ------------------------------- */

  @Get("stats")
  @Protected("blog:read")
  @RequirePermissions("blog:read")
  async stats() {
    return this.blog.stats();
  }

  @Get("articles")
  @Protected("blog:read")
  @RequirePermissions("blog:read")
  async listArticles(
    @Query("search") search?: string,
    @Query("status") status?: string,
    @Query("categoryId") categoryId?: string,
    @Query("sort") sortParam?: string,
    @Query("page") page?: string,
    @Query("pageSize") pageSize?: string,
  ) {
    const sort = sortParam === "oldest" || sortParam === "views" || sortParam === "title" ? sortParam : "recent";
    const stat: BlogStatus | "all" =
      status === "draft" || status === "published" || status === "scheduled" ? status : "all";
    return this.blog.listArticlesAdmin({
      search,
      status: stat,
      categoryId,
      sort,
      page: page ? Number.parseInt(page, 10) || 1 : 1,
      pageSize: pageSize ? Number.parseInt(pageSize, 10) || undefined : undefined,
    });
  }

  /* ------------------------------- articles -------------------------------- */

  @Get("articles/:id")
  @Protected("blog:read")
  @RequirePermissions("blog:read")
  async getArticle(@Param("id") id: string) {
    return this.blog.getArticleById(id);
  }

  @Post("articles")
  @Protected("blog:write")
  @RequirePermissions("blog:write")
  async createArticle(
    @Body(new ZodValidationPipe(blogArticleUpsertSchema)) dto: BlogArticleUpsertDto,
    @CurrentUser() actor: AuthPrincipal,
  ) {
    const result = await this.blog.createArticle(dto, actor);
    await this.audit.record({
      actor,
      action: "blog.article.create",
      targetType: "blogArticle",
      targetId: result.id,
      summary: `Created article "${result.title}" (/blog/${result.slug}, ${result.status})`,
      metadata: { status: result.status, slug: result.slug },
    });
    return result;
  }

  @Post("articles/:id")
  @Protected("blog:write")
  @RequirePermissions("blog:write")
  async updateArticle(
    @Param("id") id: string,
    @Body(new ZodValidationPipe(blogArticleUpsertSchema)) dto: BlogArticleUpsertDto,
    @CurrentUser() actor: AuthPrincipal,
  ) {
    const result = await this.blog.updateArticle(id, dto, actor);
    await this.audit.record({
      actor,
      action: "blog.article.update",
      targetType: "blogArticle",
      targetId: id,
      summary: `Updated article "${result.title}" (/blog/${result.slug}, ${result.status})`,
      metadata: { status: result.status, slug: result.slug },
    });
    return result;
  }

  @Post("articles/:id/status")
  @Protected("blog:write")
  @RequirePermissions("blog:write")
  async setArticleStatus(
    @Param("id") id: string,
    @Body(new ZodValidationPipe(blogArticleStatusSchema)) dto: BlogArticleStatusDto,
    @CurrentUser() actor: AuthPrincipal,
  ) {
    const result = await this.blog.setArticleStatus(id, dto.status, dto.publishAt, actor);
    await this.audit.record({
      actor,
      action:
        dto.status === "published"
          ? "blog.article.publish"
          : dto.status === "scheduled"
            ? "blog.article.schedule"
            : "blog.article.unpublish",
      targetType: "blogArticle",
      targetId: id,
      summary:
        dto.status === "scheduled"
          ? `Article "${result.title}" scheduled for ${new Date(result.publishAt ?? Date.now()).toISOString()}`
          : `Article "${result.title}" is now ${dto.status}`,
    });
    return result;
  }

  @Post("articles/:id/duplicate")
  @Protected("blog:write")
  @RequirePermissions("blog:write")
  async duplicateArticle(@Param("id") id: string, @CurrentUser() actor: AuthPrincipal) {
    const result = await this.blog.duplicateArticle(id, actor);
    await this.audit.record({
      actor,
      action: "blog.article.duplicate",
      targetType: "blogArticle",
      targetId: result.id,
      summary: `Duplicated article into a new draft "${result.title}"`,
    });
    return result;
  }

  @Delete("articles/:id")
  @Protected("blog:write")
  @RequirePermissions("blog:write")
  async deleteArticle(@Param("id") id: string, @CurrentUser() actor: AuthPrincipal) {
    const existing = await this.blog.getArticleById(id);
    await this.blog.deleteArticle(id);
    await this.audit.record({
      actor,
      action: "blog.article.delete",
      targetType: "blogArticle",
      targetId: id,
      summary: `Deleted article "${existing.title}" (/blog/${existing.slug})`,
    });
    return { deleted: true };
  }

  /* ------------------------------ categories ------------------------------- */

  @Get("categories")
  @Protected("blog:read")
  @RequirePermissions("blog:read")
  async listCategories() {
    return this.blog.listCategories();
  }

  @Post("categories")
  @Protected("blog:write")
  @RequirePermissions("blog:write")
  async createCategory(
    @Body(new ZodValidationPipe(blogCategoryUpsertSchema)) dto: BlogCategoryUpsertDto,
    @CurrentUser() actor: AuthPrincipal,
  ) {
    const result = await this.blog.createCategory(dto);
    await this.audit.record({
      actor,
      action: "blog.category.create",
      targetType: "blogCategory",
      targetId: result.id,
      summary: `Created blog category "${result.name}"`,
    });
    return result;
  }

  @Post("categories/:id")
  @Protected("blog:write")
  @RequirePermissions("blog:write")
  async updateCategory(
    @Param("id") id: string,
    @Body(new ZodValidationPipe(blogCategoryUpsertSchema)) dto: BlogCategoryUpsertDto,
    @CurrentUser() actor: AuthPrincipal,
  ) {
    const result = await this.blog.updateCategory(id, dto);
    await this.audit.record({
      actor,
      action: "blog.category.update",
      targetType: "blogCategory",
      targetId: id,
      summary: `Updated blog category "${result.name}"`,
    });
    return result;
  }

  @Delete("categories/:id")
  @Protected("blog:write")
  @RequirePermissions("blog:write")
  async deleteCategory(@Param("id") id: string, @CurrentUser() actor: AuthPrincipal) {
    await this.blog.deleteCategory(id);
    await this.audit.record({
      actor,
      action: "blog.category.delete",
      targetType: "blogCategory",
      targetId: id,
      summary: "Deleted a blog category",
    });
    return { deleted: true };
  }
}

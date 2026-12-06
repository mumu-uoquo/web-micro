<template>
  <!--
    基于原生 el-pagination：
    - 精确分页（total >= 0）：原样使用 total、pager 等原生能力
    - 游标分页 / 模糊分页：不设 total，用 page-count 让“下一页”按 nextPage 启用，
      layout 仅保留 sizes、prev、next，按钮的样式与多语言由原生组件提供
    未声明的属性（size、background、small、disabled、page-sizes、prev-text 等）原样透传给 el-pagination
  -->
  <el-pagination
    :total="isExact ? exactTotal : undefined"
    :page-count="isExact ? undefined : fuzzyPageCount"
    :layout="isExact ? exactLayout : navLayout"
    :current-page="isExact ? currentPage : navCurrent"
    :page-size="pageSize"
    @current-change="handleCurrentChange"
    @size-change="handleSizeChange"
  />
</template>

<script setup lang="ts">
import { computed, type PropType } from "vue";
import { getPaginationMode, toNumber, type PageRequest, type PageResultLike } from "./utils";

defineOptions({ name: "Pagination" });

/** 精确分页的默认布局 */
const DEFAULT_LAYOUT = "sizes, prev, pager, next";

const props = defineProps({
  /** 后台返回的分页信息（PageResult），用于判断分页模式 */
  result: {
    type: Object as PropType<PageResultLike | null | undefined>,
    default: undefined,
  },
  /** 总数据量，与 el-pagination 一致；未传 result 时用于判断精确分页 */
  total: {
    type: [Number, String],
    default: undefined,
  },
  /** 当前页码（从1开始），与 el-pagination 的 current-page 一致 */
  currentPage: {
    type: Number,
    default: 1,
  },
  /** 每页数量，与 el-pagination 的 page-size 一致 */
  pageSize: {
    type: Number,
    default: 10,
  },
  /**
   * 布局，与 el-pagination 的 layout 一致。未传入时精确分页使用 DEFAULT_LAYOUT。
   * 游标/模糊模式只显示上一页、下一页；布局中包含 sizes 时才显示每页条数下拉框。
   */
  layout: {
    type: String,
    default: undefined,
  },
});

/**
 * 分页请求事件：携带完整的 PageRequest（pageNum、pageSize、prevCursor、nextCursor），
 * 父组件据此写回查询参数并重新请求。
 */
const emit = defineEmits<{
  (e: "request", payload: Required<PageRequest>): void;
}>();

/* ***************************** 分页模式 ********************************* */
// 尚未收到数据（无 result 且未传 total）时按精确分页渲染，避免首次加载时布局闪动
const mode = computed(() => {
  if (!props.result && props.total === undefined) {
    return "exact";
  }
  return getPaginationMode(props.result ?? { total: props.total });
});
const isExact = computed(() => mode.value === "exact");

/** 精确分页的总数：后台 long 可能以字符串返回，统一转为 number */
const exactTotal = computed(() => toNumber(props.result?.total) ?? toNumber(props.total) ?? 0);

/** 是否可以向前翻页（游标与模糊模式统一以 prevPage 为准） */
const hasPrev = computed(() => !!props.result?.prevPage);

/** 是否可以向后翻页（游标与模糊模式统一以 nextPage 为准） */
const hasNext = computed(() => !!props.result?.nextPage);

/**
 * 游标/模糊模式下传给原生组件的相对页码：原生“上一页”仅在 currentPage > 1 时可点，
 * 因此有上一页时为 2，否则为 1，使上一页按钮严格跟随 prevPage。真实页码不在此处使用。
 */
const navCurrent = computed(() => (hasPrev.value ? 2 : 1));

/** 游标/模糊模式下的总页数：相对页码 +1 表示还能下一页，否则“下一页”被禁用 */
const fuzzyPageCount = computed(() => navCurrent.value + (hasNext.value ? 1 : 0));

/** 精确分页的布局：调用方传入则以传入为准，否则使用默认布局 */
const exactLayout = computed(() => props.layout ?? DEFAULT_LAYOUT);

/**
 * 游标/模糊模式的布局：只有上一页、下一页；
 * 布局中包含 sizes 时才显示每页条数下拉框，未包含则不显示
 */
const navLayout = computed(() => {
  const hasSizes = exactLayout.value
    .split(",")
    .map((item) => item.trim())
    .includes("sizes");
  return hasSizes ? "sizes, prev, next" : "prev, next";
});

/* ***************************** 事件处理 ********************************* */
/**
 * 页码变更：原生组件点击上一页、下一页或页码时触发。
 * 游标模式下，前进携带本页 nextCursor，后退携带本页 prevCursor；
 * 模糊模式只按页码翻页。是否允许翻页由 prevPage、nextPage 决定。
 */
function handleCurrentChange(page: number) {
  if (isExact.value) {
    emit("request", { pageNum: page, pageSize: props.pageSize, prevCursor: "", nextCursor: "" });
    return;
  }

  // 原生组件传回的是相对页码，方向由它与 navCurrent 的大小关系判断
  const forward = page > navCurrent.value;
  if (forward ? !hasNext.value : !hasPrev.value) {
    return;
  }

  // 真实目标页码基于父页面传入的 currentPage 计算
  const targetPage = forward ? props.currentPage + 1 : Math.max(1, props.currentPage - 1);
  const useCursor = mode.value === "cursor";
  emit("request", {
    pageNum: targetPage,
    pageSize: props.pageSize,
    prevCursor: useCursor && !forward ? props.result?.prevCursor || "" : "",
    nextCursor: useCursor && forward ? props.result?.nextCursor || "" : "",
  });
}

/**
 * 每页数量变更：回到第一页，并清空游标
 */
function handleSizeChange(size: number) {
  emit("request", { pageNum: 1, pageSize: size, prevCursor: "", nextCursor: "" });
}
</script>

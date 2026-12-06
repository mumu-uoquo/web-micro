/**
 * 分页模式
 * - exact：精确分页，后台返回 total >= 0
 * - cursor：游标分页，后台返回 total = -1 且 prevCursor / nextCursor 任一有值
 * - fuzzy：模糊分页，其余情况，仅依据 prevPage / nextPage 判断能否翻页
 */
export type PaginationMode = "exact" | "cursor" | "fuzzy";

/**
 * 分页请求参数（与后台 PageRequest 对应）
 */
export interface PageRequest {
  /** 当前页码（从1开始） */
  pageNum?: number;
  /** 每页数量 */
  pageSize?: number;
  /** 向后翻页的游标：上一页返回的 nextCursor */
  nextCursor?: string;
  /** 向前翻页的游标：当前页返回的 prevCursor */
  prevCursor?: string;
}

/**
 * 分页结果（与后台 PageResult 对应，仅取分页相关字段）
 */
export interface PageResultLike {
  /** 后台 long 类型，传输时可能为字符串 */
  total?: number | string;
  pageNum?: number;
  pageSize?: number;
  prevPage?: boolean;
  nextPage?: boolean;
  prevCursor?: string;
  nextCursor?: string;
}

/**
 * 将后台返回的数值转为 number。后台 long 类型会以字符串输出，因此同时兼容 number 与 string。
 * 空值或无法解析时返回 undefined。
 * @param value 原始值
 */
export function toNumber(value: unknown): number | undefined {
  if (value === null || value === undefined || value === "") {
    return undefined;
  }
  const num = Number(value);
  return Number.isFinite(num) ? num : undefined;
}

/**
 * 根据分页结果判断分页模式
 * @param result 后台返回的分页信息
 */
export function getPaginationMode(result?: PageResultLike | null): PaginationMode {
  if (!result) {
    return "fuzzy";
  }
  const total = toNumber(result.total);
  if (total !== undefined && total >= 0) {
    return "exact";
  }
  if (total === -1 && (!!result.prevCursor || !!result.nextCursor)) {
    return "cursor";
  }
  return "fuzzy";
}

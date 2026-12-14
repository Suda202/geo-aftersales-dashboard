"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { brandRows, type BrandRow } from "@/features/brands/data/brands.mock";
import { defaultGlobalFilters } from "@/features/shared/data/filter-options";
import { initialBrandProfile, initialProjects, type BrandProfile, type Project } from "@/features/shared/data/projects";
import type { GlobalFilterState } from "@/types/analytics";
import { brandFacts, type BrandFact } from "@/features/overview/data/perception.mock";
import { countriesOf, identities, permissionsOf, type Identity } from "@/features/shared/data/org";

type DashboardContextValue = {
  /** 全局筛选状态 */
  globalFilters: GlobalFilterState;
  setGlobalFilters: (filters: GlobalFilterState) => void;
  /** 项目（产品线或子品牌）与当前项目 */
  projects: Project[];
  currentProject: Project;
  setCurrentProjectId: (id: string) => void;
  addProject: (project: Omit<Project, "id" | "dataReady">, competitors?: CompetitorInput[]) => string;
  updateProject: (id: string, patch: Partial<Omit<Project, "id">>, competitors?: CompetitorInput[]) => void;
  /** 企业品牌信息（所有项目共用）；保存时同步到各项目里的监测对象本身 */
  brandProfile: BrandProfile;
  saveBrandProfile: (profile: BrandProfile) => void;
  /** 全部项目的品牌；「品牌与项目」页编辑、提示词详情的品牌对比都读这一份 */
  brands: BrandRow[];
  setBrands: React.Dispatch<React.SetStateAction<BrandRow[]>>;
  /** 品牌事实库（按项目）：「品牌事实」设置页编辑，概览「准确性」读同一份 */
  facts: BrandFact[];
  setFacts: (updater: (current: BrandFact[]) => BrandFact[]) => void;
  /** 当前身份（总部/区域/国家）与其可见范围；原型无登录，侧栏切换 */
  identity: Identity;
  setIdentityId: (id: string) => void;
  visibleCountries: string[];
  permissions: ReturnType<typeof permissionsOf>;
  /** 当前身份可见的项目：项目国家与身份国家有交集 */
  visibleProjects: Project[];
  /** Toast 通知 */
  toast: string;
  notify: (message: string) => void;
};

/** 项目设置里编辑的竞品：名称 + 别名 + 域名；id 有值表示已有竞品 */
export type CompetitorInput = { id?: string; name: string; aliases: string[]; domains: string[] };

const competitorColors = ["#0f8f8f", "#2769d8", "#884fe6", "#e07a1f", "#d23f6b", "#5b6b7f"];

/** 用项目设置里的竞品列表替换该项目的竞品；已有竞品保留别名等其他配置 */
function applyCompetitors(current: BrandRow[], project: Project, competitors: CompetitorInput[]): BrandRow[] {
  const others = current.filter((brand) => brand.projectId !== project.id || brand.isCurrent);
  const existing = new Map(current.filter((brand) => brand.projectId === project.id).map((brand) => [brand.id, brand]));
  const next = competitors
    .filter((item) => item.name.trim())
    .map((item, index): BrandRow => {
      const name = item.name.trim();
      const domains = item.domains;
      const old = item.id ? existing.get(item.id) : undefined;
      const aliases = [...new Set(item.aliases.map((alias) => alias.trim()).filter((alias) => alias && alias.toLowerCase() !== name.toLowerCase()))];
      if (old) {
        return {
          ...old,
          name,
          trackedName: name,
          aliases,
          domains,
        };
      }
      return {
        id: `${project.id}-${name.toLowerCase().replace(/\s+/g, "-")}-${Date.now()}-${index}`,
        projectId: project.id,
        color: competitorColors[index % competitorColors.length],
        name,
        trackedName: name,
        aliases,
        domains,
      };
    });
  return [...others, ...next];
}

const DashboardContext = createContext<DashboardContextValue | null>(null);

export function DashboardProvider({ children }: { children: React.ReactNode }) {
  const [globalFilters, setGlobalFilters] = useState<GlobalFilterState>(defaultGlobalFilters);
  const [projects, setProjects] = useState<Project[]>(initialProjects);
  const [currentProjectId, setCurrentProjectId] = useState(initialProjects[0].id);
  const [brands, setBrands] = useState<BrandRow[]>(brandRows);
  const [brandProfile, setBrandProfile] = useState<BrandProfile>(initialBrandProfile);
  const [factsByProject, setFactsByProject] = useState<Record<string, BrandFact[]>>({ [initialProjects[0].id]: brandFacts });
  const [toast, setToast] = useState("");
  const [identityId, changeIdentityId] = useState(identities[0].id);
  const identity = identities.find((item) => item.id === identityId) ?? identities[0];
  const visibleCountries = useMemo(() => countriesOf(identity), [identity]);
  const setIdentityId = useCallback((id: string) => {
    changeIdentityId(id);
    setGlobalFilters(defaultGlobalFilters);
  }, []);
  const permissions = useMemo(() => permissionsOf(identity), [identity]);
  const visibleProjects = useMemo(
    () => projects.filter((project) => project.markets.some((market) => visibleCountries.includes(market))),
    [projects, visibleCountries]
  );

  const notify = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(""), 2200);
  }, []);

  const addProject = useCallback((project: Omit<Project, "id" | "dataReady">, competitors: CompetitorInput[] = []) => {
    const id = `project-${Date.now()}`;
    const created: Project = { ...project, id, dataReady: false };
    setProjects((current) => [...current, created]);
    // 新项目沿用监测对象本身，竞品按项目设置填写
    setBrands((current) => {
      const own = current.find((brand) => brand.isCurrent);
      const withOwn = own ? [...current, { ...own, id: `${own.id}-${id}`, projectId: id, markets: project.markets }] : current;
      return applyCompetitors(withOwn, created, competitors);
    });
    setCurrentProjectId(id);
    return id;
  }, []);

  const updateProject = useCallback(
    (id: string, patch: Partial<Omit<Project, "id">>, competitors?: CompetitorInput[]) => {
      const target = projects.find((project) => project.id === id);
      if (!target) return;
      const updated = { ...target, ...patch };
      setProjects((current) => current.map((project) => (project.id === id ? updated : project)));
      setBrands((current) =>
        applyCompetitors(
          current,
          updated,
          competitors ??
            current
              .filter((brand) => brand.projectId === id && !brand.isCurrent)
              .map((brand) => ({ id: brand.id, name: brand.name, aliases: brand.aliases, domains: brand.domains }))
        )
      );
    },
    [projects]
  );

  const saveBrandProfile = useCallback((profile: BrandProfile) => {
    setBrandProfile(profile);
    setBrands((current) =>
      current.map((brand) =>
        brand.isCurrent
          ? {
              ...brand,
              name: profile.brandName,
              trackedName: profile.brandName,
              aliases: profile.aliases,
              domains: profile.domains,
            }
          : brand
      )
    );
  }, []);

  // 切身份后当前项目不在可见范围，回落到第一个可见项目
  useEffect(() => {
    if (visibleProjects.length && !visibleProjects.some((project) => project.id === currentProjectId)) {
      setCurrentProjectId(visibleProjects[0].id);
    }
  }, [visibleProjects, currentProjectId]);

  const currentProject =
    visibleProjects.find((project) => project.id === currentProjectId) ?? visibleProjects[0] ?? {
      id: "no-visible-project", name: "无可见项目", markets: [], languages: [], platforms: [], dataReady: false,
    };
  const facts = factsByProject[currentProject.id] ?? [];
  const setFacts = useCallback(
    (updater: (current: BrandFact[]) => BrandFact[]) =>
      setFactsByProject((all) => ({ ...all, [currentProject.id]: updater(all[currentProject.id] ?? []) })),
    [currentProject.id]
  );

  return (
    <DashboardContext.Provider
      value={{
        globalFilters,
        setGlobalFilters,
        projects,
        currentProject,
        setCurrentProjectId,
        addProject,
        updateProject,
        brandProfile,
        saveBrandProfile,
        brands,
        setBrands,
        facts,
        setFacts,
        identity,
        setIdentityId,
        visibleCountries,
        permissions,
        visibleProjects,
        toast,
        notify,
      }}
    >
      {children}
    </DashboardContext.Provider>
  );
}

export function useDashboard() {
  const context = useContext(DashboardContext);

  if (!context) {
    throw new Error("useDashboard must be used within a DashboardProvider");
  }

  return context;
}

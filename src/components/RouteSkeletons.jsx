import PropTypes from 'prop-types';
import { LoadingRegion, SkBlock, SkCircle, SkLine } from './Skeleton';

function PackCardSkeleton({ index = 0 }) {
  return (
    <div className="space-y-3 rounded-[16px] border border-line bg-surface p-4">
      <SkBlock className="aspect-[16/10] w-full rounded-[12px]" index={index} />
      <SkLine width="64%" height="1.15rem" index={index + 1} />
      <SkLine width="92%" height="0.875rem" index={index + 2} />
      <div className="flex items-center gap-1.5 pt-1">
        {Array.from({ length: 8 }, (_, d) => (
          <SkCircle key={d} size={14} index={index + d} />
        ))}
      </div>
    </div>
  );
}

PackCardSkeleton.propTypes = {
  index: PropTypes.number,
};

export function HomeSkeleton() {
  return (
    <LoadingRegion busy label="home">
      <div className="cu-skeleton-region space-y-8 lg:space-y-12">
        <div className="mx-auto w-full max-w-[1280px] px-4 pt-4 lg:px-6">
          <div className="relative flex h-[clamp(620px,86svh,800px)] flex-col justify-between overflow-hidden rounded-[24px] border border-line bg-surface p-6 sm:p-8">
            <div className="max-w-xl space-y-4">
              <h1
                className="py-1 font-display font-medium tracking-[-0.03em] text-ink max-w-[11ch]"
                style={{ fontSize: 'clamp(2.6rem, 6vw, 5.4rem)', lineHeight: 1.08 }}
              >
                Color is what they remember.
              </h1>
              <SkLine width="78%" height="1.125rem" index={1} />
              <div className="flex gap-3 pt-1">
                <SkBlock className="h-[52px] w-36 rounded-chip" index={2} />
                <SkBlock className="h-[52px] w-36 rounded-chip" index={3} />
              </div>
            </div>
            <div className="flex items-center justify-between border-t border-line pt-4">
              <div className="flex gap-2">
                {Array.from({ length: 8 }, (_, i) => (
                  <SkCircle key={i} size={40} index={i} />
                ))}
              </div>
              <SkBlock className="h-10 w-44 rounded-chip" index={4} />
            </div>
          </div>
        </div>

        <div className="mx-auto w-full max-w-[1280px] space-y-5 px-4 lg:px-6">
          <SkLine width="40%" height="2.25rem" index={1} />
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }, (_, i) => (
              <PackCardSkeleton key={i} index={i} />
            ))}
          </div>
        </div>

        <div className="mx-auto w-full max-w-[1280px] space-y-4 px-4 lg:px-6">
          <SkLine width="40%" height="2.25rem" index={2} />
          <SkBlock className="h-[320px] w-full rounded-[16px]" index={3} />
        </div>

        <div className="mx-auto w-full max-w-[1280px] grid grid-cols-1 gap-4 px-4 sm:grid-cols-2 lg:grid-cols-4 lg:px-6">
          {Array.from({ length: 4 }, (_, i) => (
            <SkBlock key={i} className="h-40 rounded-[16px]" index={i} />
          ))}
        </div>
      </div>
    </LoadingRegion>
  );
}

export function ColorsSkeleton() {
  return (
    <LoadingRegion busy label="colors">
      <div className="cu-skeleton-region mx-auto w-full max-w-[1360px] space-y-6 px-4 py-10 sm:px-6 lg:px-8">
        <div className="space-y-2">
          <SkLine width="40%" height="2.5rem" index={0} />
          <SkLine width="64%" height="1rem" index={1} />
        </div>
        <div className="flex flex-wrap gap-3">
          <SkBlock className="h-11 w-64 rounded-control" index={2} />
          {Array.from({ length: 6 }, (_, i) => (
            <SkBlock key={i} className="h-10 w-20 rounded-chip" index={i + 3} />
          ))}
        </div>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 12 }, (_, i) => (
            <div key={i} className="space-y-2 rounded-[16px] border border-line bg-surface p-3">
              <SkBlock className="h-28 w-full rounded-[12px]" index={i} />
              <SkLine width="78%" height="1rem" index={i + 1} />
              <SkLine width="40%" height="0.875rem" index={i + 2} />
            </div>
          ))}
        </div>
      </div>
    </LoadingRegion>
  );
}

export function FamilySkeleton() {
  return (
    <LoadingRegion busy label="color family">
      <div className="cu-skeleton-region mx-auto w-full max-w-[1360px] space-y-8 px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <SkBlock className="h-64 rounded-[20px] lg:col-span-5" index={0} />
          <div className="space-y-4 lg:col-span-7">
            <SkLine width="60%" height="2.75rem" index={1} />
            <SkLine width="40%" height="1.25rem" index={2} />
            <SkLine width="92%" height="1rem" index={3} />
          </div>
        </div>
        <div className="grid grid-cols-11 gap-2">
          {Array.from({ length: 11 }, (_, i) => (
            <SkBlock key={i} className="h-20 rounded-[10px]" index={i} />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <SkBlock className="h-44 rounded-[16px]" index={4} />
          <SkBlock className="h-44 rounded-[16px]" index={5} />
        </div>
      </div>
    </LoadingRegion>
  );
}

export function PacksSkeleton() {
  return (
    <LoadingRegion busy label="packs">
      <div className="cu-skeleton-region mx-auto w-full max-w-[1360px] space-y-6 px-4 py-10 sm:px-6 lg:px-8">
        <div className="space-y-2">
          <SkLine width="40%" height="2.5rem" index={0} />
          <SkLine width="64%" height="1rem" index={1} />
        </div>
        <div className="flex flex-wrap gap-2">
          {Array.from({ length: 8 }, (_, i) => (
            <SkBlock key={i} className="h-10 w-24 rounded-chip" index={i} />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 12 }, (_, i) => (
            <PackCardSkeleton key={i} index={i} />
          ))}
        </div>
      </div>
    </LoadingRegion>
  );
}

export function PackDetailSkeleton() {
  return (
    <LoadingRegion busy label="pack detail">
      <div className="cu-skeleton-region mx-auto w-full max-w-[1360px] space-y-8 px-4 py-10 sm:px-6 lg:px-8">
        <div className="space-y-3">
          <SkLine width="60%" height="2.5rem" index={0} />
          <SkLine width="78%" height="1rem" index={1} />
        </div>
        <div className="space-y-3">
          <SkBlock className="h-11 w-full rounded-[12px]" index={2} />
          <SkBlock className="h-[420px] w-full rounded-[16px]" index={3} />
        </div>
        <div className="space-y-3">
          {Array.from({ length: 8 }, (_, r) => (
            <div key={r} className="grid grid-cols-11 gap-1.5">
              {Array.from({ length: 11 }, (_, c) => (
                <SkBlock key={c} className="h-10 rounded-[6px]" index={r + c} />
              ))}
            </div>
          ))}
        </div>
        <SkBlock className="h-44 w-full rounded-[16px]" index={4} />
      </div>
    </LoadingRegion>
  );
}

export function ToolsSkeleton() {
  return (
    <LoadingRegion busy label="tools">
      <div className="cu-skeleton-region mx-auto w-full max-w-[1440px] space-y-4 px-4 py-6 sm:px-6 lg:px-8">
        <SkBlock className="h-[62px] w-full rounded-[16px]" index={0} />
        <SkBlock className="h-[96px] w-full rounded-[16px]" index={1} />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <SkBlock className="h-[490px] rounded-[16px]" index={2} />
          <SkBlock className="h-[490px] rounded-[16px]" index={3} />
        </div>
      </div>
    </LoadingRegion>
  );
}

export function ToolDetailSkeleton() {
  return (
    <LoadingRegion busy label="tool">
      <div className="cu-skeleton-region mx-auto w-full max-w-[1360px] space-y-6 px-4 py-10 sm:px-6 lg:px-8">
        <div className="space-y-2">
          <SkLine width="40%" height="2.25rem" index={0} />
          <SkLine width="64%" height="1rem" index={1} />
        </div>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <SkBlock className="h-72 rounded-[16px]" index={2} />
          <SkBlock className="h-72 rounded-[16px]" index={3} />
        </div>
      </div>
    </LoadingRegion>
  );
}

export function StudioSkeleton() {
  return (
    <LoadingRegion busy label="studio">
      <div className="cu-skeleton-region mx-auto w-full max-w-[1360px] space-y-6 px-4 py-10 sm:px-6 lg:px-8">
        <SkLine width="40%" height="2.25rem" index={0} />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <SkBlock className="h-[500px] rounded-[16px] lg:col-span-3" index={1} />
          <SkBlock className="h-[500px] rounded-[16px] lg:col-span-4" index={2} />
          <SkBlock className="h-[500px] rounded-[16px] lg:col-span-5" index={3} />
        </div>
      </div>
    </LoadingRegion>
  );
}

export function RouteSkeletonForPath({ pathname }) {
  if (pathname === '/') return <HomeSkeleton />;
  if (pathname === '/colors') return <ColorsSkeleton />;
  if (pathname === '/space') {
    return (
      <LoadingRegion busy label="3D space">
        <div className="cu-skeleton-region mx-auto w-full max-w-[1360px] px-4 py-6 sm:px-6 lg:px-8">
          <SkBlock className="h-[calc(100svh-8rem)] w-full rounded-[20px]" index={0} />
        </div>
      </LoadingRegion>
    );
  }
  if (pathname.startsWith('/colors/')) return <FamilySkeleton />;
  if (pathname === '/packs') return <PacksSkeleton />;
  if (pathname.startsWith('/packs/')) return <PackDetailSkeleton />;
  if (pathname === '/studio') return <StudioSkeleton />;
  if (pathname === '/tools') return <ToolsSkeleton />;
  if (pathname.startsWith('/tools/')) return <ToolDetailSkeleton />;
  return <ToolDetailSkeleton />;
}

RouteSkeletonForPath.propTypes = {
  pathname: PropTypes.string.isRequired,
};

import { useEffect, useRef, useState, type ReactNode } from "react";
import { computeParallax3DTransform } from "../spatial/choreography";

interface Parallax3DProps {
  children: ReactNode;
  className?: string;
  intensity?: number;
  disabled?: boolean;
}

export function Parallax3D({
  children,
  className = "",
  intensity = 1.0,
  disabled = false,
}: Parallax3DProps) {
  const elRef = useRef<HTMLDivElement | null>(null);
  const [transformStyle, setTransformStyle] = useState<string>("none");

  useEffect(() => {
    if (disabled) {
      setTransformStyle("none");
      return;
    }

    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mediaQuery.matches) {
      setTransformStyle("none");
      return;
    }

    let rafId = 0;
    let pointerX = 0;
    let pointerY = 0;

    const update = () => {
      rafId = 0;
      const node = elRef.current;
      if (!node) return;
      const rect = node.getBoundingClientRect();
      const vh = Math.max(1, window.innerHeight);
      const centerY = rect.top + rect.height / 2;
      const normOffset = (centerY - vh / 2) / (vh * 0.7);
      const { translateX, translateY, translateZ, rotateX, rotateY, scale } =
        computeParallax3DTransform(normOffset, intensity, pointerX, pointerY);
      setTransformStyle(
        `perspective(1200px) translate3d(${translateX.toFixed(1)}px, ${translateY.toFixed(1)}px, ${translateZ.toFixed(1)}px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) scale(${scale.toFixed(4)})`,
      );
    };

    const schedule = () => {
      if (!rafId) rafId = requestAnimationFrame(update);
    };

    const handlePointerMove = (e: PointerEvent) => {
      const w = Math.max(1, window.innerWidth);
      const h = Math.max(1, window.innerHeight);
      pointerX = (e.clientX / w) * 2 - 1;
      pointerY = (e.clientY / h) * 2 - 1;
      schedule();
    };

    const handlePointerLeave = () => {
      pointerX = 0;
      pointerY = 0;
      schedule();
    };

    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });
    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    document.addEventListener("mouseleave", handlePointerLeave);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("pointermove", handlePointerMove);
      document.removeEventListener("mouseleave", handlePointerLeave);
    };
  }, [disabled, intensity]);

  return (
    <div
      ref={elRef}
      className={`will-change-transform ${className}`}
      style={{
        transform: transformStyle,
        transition: "transform 130ms cubic-bezier(0.22, 1, 0.36, 1)",
      }}
    >
      {children}
    </div>
  );
}

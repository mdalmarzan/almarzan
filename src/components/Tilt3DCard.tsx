import {
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
  type MouseEvent,
} from "react";
import { computePointerTilt } from "../spatial/choreography";

interface TiltCardStyle extends CSSProperties {
  "--pointer-x": string;
  "--pointer-y": string;
  "--pointer-image-x": string;
  "--pointer-image-y": string;
  "--pointer-frame-x": string;
  "--pointer-frame-y": string;
  "--pointer-orbit-x": string;
  "--pointer-orbit-y": string;
}

interface Tilt3DCardProps {
  children: ReactNode;
  className?: string;
  maxTilt?: number;
  depth?: number;
  disabled?: boolean;
}

export function Tilt3DCard({
  children,
  className = "",
  maxTilt = 7,
  depth = 18,
  disabled = false,
}: Tilt3DCardProps) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [tilt, setTilt] = useState({
    rotateX: 0,
    rotateY: 0,
    pointerX: 0,
    pointerY: 0,
    active: false,
  });

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    if (disabled || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    const { rotateX, rotateY } = computePointerTilt(nx, ny, maxTilt);
    setTilt({ rotateX, rotateY, pointerX: nx, pointerY: ny, active: true });
  };

  const handleMouseLeave = () => {
    setTilt({ rotateX: 0, rotateY: 0, pointerX: 0, pointerY: 0, active: false });
  };

  const style: TiltCardStyle = {
    "--pointer-x": `${((tilt.pointerX + 1) * 50).toFixed(2)}%`,
    "--pointer-y": `${((tilt.pointerY + 1) * 50).toFixed(2)}%`,
    "--pointer-image-x": `${(tilt.pointerX * 2).toFixed(2)}px`,
    "--pointer-image-y": `${(tilt.pointerY * 2).toFixed(2)}px`,
    "--pointer-frame-x": `${(tilt.pointerX * 3).toFixed(2)}px`,
    "--pointer-frame-y": `${(tilt.pointerY * 3).toFixed(2)}px`,
    "--pointer-orbit-x": `${(tilt.pointerX * 5).toFixed(2)}px`,
    "--pointer-orbit-y": `${(tilt.pointerY * 5).toFixed(2)}px`,
    transform: disabled
      ? "none"
      : `perspective(1100px) rotateX(${tilt.rotateX.toFixed(2)}deg) rotateY(${tilt.rotateY.toFixed(2)}deg) translateZ(${tilt.active ? depth : 0}px)`,
    transition: tilt.active
      ? "transform 110ms cubic-bezier(0.16, 1, 0.3, 1)"
      : "transform 420ms cubic-bezier(0.16, 1, 0.3, 1)",
  };

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={`tilt-3d-shell ${className}`}
      style={style}
    >
      {children}
    </div>
  );
}

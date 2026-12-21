'use client';
import type {ReactNode} from 'react';
const resumeGame = (resume?: () => void) => resume?.();
export const useGameBreak = () => resumeGame;
export default function GameFoodBreak({children}: {children:ReactNode}) { return <>{children}</>; }

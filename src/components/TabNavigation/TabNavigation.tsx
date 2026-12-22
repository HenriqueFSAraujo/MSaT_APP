import { Button } from '@/components/ui/button';
import { useTabNavigation } from '@/hooks/useTabNavigation';
import { ChevronLeft } from 'lucide-react';

interface TabNavigationProps {
    currentTab: string;
    className?: string;
}

export const TabNavigation = ({ currentTab, className = "" }: TabNavigationProps) => {
    const {
        navigateToPreviousTab,
        canGoBack
    } = useTabNavigation(currentTab);

    if (!canGoBack()) {
        return null;
    }

    return (
        <Button
            variant="outline"
            onClick={navigateToPreviousTab}
            className={`flex items-center gap-2 ${className}`}
        >
            <ChevronLeft className="w-4 h-4" />
            Voltar
        </Button>
    );
};

import { ButtonGroup, ButtonGroupOption } from "@/components/ButtonGroup";
import { FeedbackCategory } from "../types";
import { useTranslation } from "react-i18next";

interface FeedbackCategorySelectorProps {
    selectedType: FeedbackCategory;
    onSelect: (type: FeedbackCategory) => void;
}

export function FeedbackCategorySelector({
    selectedType,
    onSelect,
}: FeedbackCategorySelectorProps) {
    const { t } = useTranslation();

    const options: ButtonGroupOption<FeedbackCategory>[] = [
        { value: "feedback", label: t("feedback.categories.feedback"), icon: "chatbubble-outline" },
        { value: "feature", label: t("feedback.categories.feature"), icon: "bulb-outline" },
        { value: "bug", label: t("feedback.categories.bug"), icon: "bug-outline" },
    ];

    return (
        <ButtonGroup
            options={options}
            value={selectedType}
            onChange={onSelect}
            className="mb-6"
        />
    );
}

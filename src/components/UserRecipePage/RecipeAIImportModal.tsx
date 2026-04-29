import { Input, Modal, message } from "antd";
import { useState } from "react";
import { useAtom } from "jotai";
import { currentRecipeAtom, currentStepAtom, isModalVisibleAtom } from "../../atom";
import { extractRecipeFromText, validateRecipe } from "../../utils/utils";

type RecipeAIImportModalProps = {
  open: boolean;
  onClose: () => void;
};

export default function RecipeAIImportModal({ open, onClose }: RecipeAIImportModalProps) {
  const [recipeText, setRecipeText] = useState("");
  const [loading, setLoading] = useState(false);
  const setCurrentRecipe = useAtom(currentRecipeAtom)[1];
  const setCurrentStep = useAtom(currentStepAtom)[1];
  const setIsModalVisible = useAtom(isModalVisibleAtom)[1];

  async function handleOk() {
    if (!recipeText.trim()) {
      message.warning("אנא הזן טקסט של מתכון.");
      return;
    }
    setLoading(true);
    try {
      const data = await extractRecipeFromText(recipeText);
      const validated = validateRecipe(data);
      if (!validated) {
        message.error("לא ניתן לפרק את המתכון.");
        return;
      }
      setCurrentRecipe(validated);
      setCurrentStep(0);
      setIsModalVisible(true);
      setRecipeText("");
      onClose();
    } catch {
      message.error("אירעה שגיאה בעת עיבוד המתכון.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Modal
      title="מתכון עם AI"
      open={open}
      onCancel={onClose}
      onOk={handleOk}
      confirmLoading={loading}
      okText="שלח ל-AI"
      cancelText="ביטול"
      destroyOnClose
    >
      <Input.TextArea
        maxLength={3000}
        value={recipeText}
        onChange={(e) => setRecipeText(e.target.value)}
        placeholder="הדבק כאן את טקסט המתכון..."
      />
    </Modal>
  );
}

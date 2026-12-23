import { useNavigate } from "react-router-dom";
import AccidentForm from "../components/AccidentForm";
import { addAccident, deleteAccident, type AccidentData } from "../store";
import { type AccidentPhoto, uploadAccidentPhotos } from "../shared/photoStorage";

export default function CreateAccident() {
  const navigate = useNavigate();

  const handleSubmit = async (values: AccidentData, photos: AccidentPhoto[]) => {
    const accident = await addAccident(values);
    if (photos.length > 0) {
      try {
        await uploadAccidentPhotos(accident.id, photos);
      } catch (error) {
        await deleteAccident(accident.id).catch(() => {});
        throw error;
      }
    }
    navigate("/");
  };

  return (
    <div>
      <div className="mb-6 flex items-center justify-start gap-3 border-b border-divider pb-4">
        <span className="font-semibold text-muted-text">Accident ID</span>
        <span className="rounded-lg bg-field px-3 py-1.5 font-semibold text-heading-text">
          Assigned on save
        </span>
      </div>
      <AccidentForm submitLabel="Save" onSubmit={handleSubmit} />
    </div>
  );
}

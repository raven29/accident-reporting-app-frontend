import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import AccidentForm from '../components/AccidentForm'
import {
  addAdditionalInformation,
  formatAccidentId,
  getAccident,
  getAdditionalInformation,
  type Accident,
  type AdditionalSupportingInformation,
} from '../store'
import {
  getAllAccidentPhotos,
  loadEntryPhotos,
  type AccidentPhoto,
  type AdditionalAccidentPhotoGroup,
} from '../shared/photoStorage'

interface LoadedAccident {
  accident: Accident | undefined
  original: AccidentPhoto[]
  additional: AdditionalAccidentPhotoGroup[]
  information: AdditionalSupportingInformation[]
}

export default function EditAccident() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [data, setData] = useState<LoadedAccident | null>(null)
  const [loadError, setLoadError] = useState('')

  useEffect(() => {
    if (!id) return
    let active = true
    setData(null)
    setLoadError('')
    getAccident(id)
      .then(async (accident) => {
        if (!accident) {
          return { accident, original: [], additional: [], information: [] }
        }
        const [photos, information] = await Promise.all([
          getAllAccidentPhotos(id),
          getAdditionalInformation(id),
        ])
        const additional = [...photos.additional]
        for (const entry of information) {
          const meta = (entry.photos ?? []).filter(
            (p) =>
              !additional
                .find((g) => g.entryId === entry.id)
                ?.photos.some((x) => x.id === p.id),
          )
          if (meta.length === 0) continue
          const loaded = await loadEntryPhotos(id, meta)
          const group = additional.find((g) => g.entryId === entry.id)
          if (group) {
            additional[additional.indexOf(group)] = {
              ...group,
              photos: [...group.photos, ...loaded],
            }
          } else {
            additional.push({ entryId: entry.id, photos: loaded })
          }
        }
        return {
          accident,
          original: photos.original,
          additional,
          information,
        }
      })
      .then((result) => {
        if (active) setData(result)
      })
      .catch((error: unknown) => {
        if (active) {
          setLoadError(
            error instanceof Error ? error.message : 'Unable to load accident.',
          )
        }
      })
    return () => {
      active = false
    }
  }, [id])

  if (loadError) {
    return (
      <div>
        <p role="alert" className="mb-4 text-red-700">{loadError}</p>
        <Link to="/" className="underline">Back to list</Link>
      </div>
    )
  }

  if (data === null) {
    return <p className="text-muted-text">Loading accident...</p>
  }

  const { accident } = data
  if (!accident) {
    return (
      <div>
        <p className="italic mb-4">Accident not found.</p>
        <Link to="/" className="underline">Back to list</Link>
      </div>
    )
  }

  return (
    <div>
      <div className="mb-6 flex flex-col gap-3 border-b border-divider pb-4 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-3xl font-bold">Add Additional Detail</h1>
        <div className="flex items-center justify-start gap-3">
          <span className="font-semibold text-muted-text">Accident ID</span>
          <span className="rounded-lg bg-field px-3 py-1.5 font-semibold text-heading-text">
            {formatAccidentId(accident.recordNumber)}
          </span>
        </div>
      </div>
      <AccidentForm
        initialValues={accident}
        initialPhotos={data.original}
        initialAdditionalPhotoGroups={data.additional}
        initialAdditionalInformation={data.information}
        readOnly
        submitLabel="Save Additional Details"
        onSubmit={async (_v, _photos, newInformation, newInformationPhotos) => {
          if (newInformation) {
            await addAdditionalInformation(
              accident.id,
              newInformation,
              newInformationPhotos,
            )
          }
          navigate('/')
        }}
      />
    </div>
  )
}

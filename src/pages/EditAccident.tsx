import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import AccidentForm from '../components/AccidentForm'
import { formatAccidentId, getAccident, updateAccident } from '../store'
import {
  getAccidentPhotos,
  getAdditionalAccidentPhotoGroups,
  saveAccidentPhotoCollections,
  type AdditionalAccidentPhotoGroup,
  type AccidentPhoto,
} from '../shared/photoStorage'
import type { AdditionalSupportingInformation } from '../store'

interface AccidentPhotoCollections {
  original: AccidentPhoto[]
  additional: AdditionalAccidentPhotoGroup[]
}

export default function EditAccident() {
  const { id } = useParams()
  const navigate = useNavigate()
  const accident = getAccident(id ?? '')
  const accidentId = accident?.id
  const [photos, setPhotos] = useState<AccidentPhotoCollections | null>(null)
  const [photoLoadError, setPhotoLoadError] = useState('')

  useEffect(() => {
    if (!id || !accidentId) return

    let active = true
    setPhotos(null)
    setPhotoLoadError('')
    Promise.all([
      getAccidentPhotos(id),
      getAdditionalAccidentPhotoGroups(id),
    ])
      .then(([original, additional]) => {
        if (active) setPhotos({ original, additional })
      })
      .catch((error: unknown) => {
        if (active) {
          setPhotoLoadError(
            error instanceof Error ? error.message : 'Unable to load accident photos.',
          )
        }
      })

    return () => {
      active = false
    }
  }, [id, accidentId])

  if (!accident) {
    return (
      <div>
        <p className="italic mb-4">Accident not found.</p>
        <Link to="/" className="underline">Back to list</Link>
      </div>
    )
  }

  if (photoLoadError) {
    return (
      <div>
        <p role="alert" className="mb-4 text-red-700">{photoLoadError}</p>
        <Link to="/" className="underline">Back to list</Link>
      </div>
    )
  }

  if (photos === null) {
    return <p className="text-muted-text">Loading accident photos...</p>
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
        initialPhotos={photos.original}
        initialAdditionalPhotoGroups={photos.additional}
        readOnly
        submitLabel="Save Additional Details"
        onSubmit={async (
          v,
          updatedPhotos,
          newInformation,
          newInformationPhotos,
        ) => {
          const additionalSupportingInformation: AdditionalSupportingInformation[] =
            newInformation
              ? [...v.additionalSupportingInformation, newInformation]
              : v.additionalSupportingInformation
          const additionalPhotoGroups = [...photos.additional]
          if (newInformation && newInformationPhotos.length > 0) {
            additionalPhotoGroups.push({
              entryId: newInformation.id,
              photos: newInformationPhotos,
            })
          }
          await saveAccidentPhotoCollections(
            id!,
            updatedPhotos,
            additionalPhotoGroups,
          )
          updateAccident(id!, {
            ...v,
            additionalSupportingInformation,
          })
          navigate('/')
        }}
      />
    </div>
  )
}

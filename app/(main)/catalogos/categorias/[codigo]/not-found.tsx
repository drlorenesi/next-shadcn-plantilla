"use client"

import Link from "next/link"
import { useParams } from "next/navigation"

import { BackButton } from "@/components/back-button"
import {
  decodeParam,
  NotFoundValue,
  NotFoundView,
} from "@/components/not-found-view"
import { buttonVariants } from "@/components/ui/button"

// notFound() from this page: an unknown or deleted category code. A
// not-found file gets no props, so the code comes from the URL (useParams).
export default function NotFound() {
  const { codigo } = useParams<{ codigo: string }>()
  return (
    <NotFoundView
      title="Categoría no encontrada"
      description={
        <>
          No hay ninguna categoría con el código{" "}
          <NotFoundValue>{decodeParam(codigo)}</NotFoundValue>. Pudo haberse
          eliminado, o el código está mal escrito.
        </>
      }
      actions={
        <>
          <BackButton fallback="/catalogos/categorias" />
          <Link href="/catalogos/categorias" className={buttonVariants()}>
            Ver categorías
          </Link>
        </>
      }
    />
  )
}

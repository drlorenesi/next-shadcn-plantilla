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

// notFound() from this page: an unknown product code. A not-found file gets
// no props, so the code comes from the URL (useParams).
export default function NotFound() {
  const { codigo } = useParams<{ codigo: string }>()
  return (
    <NotFoundView
      title="Producto no encontrado"
      description={
        <>
          No hay ningún producto con el código{" "}
          <NotFoundValue>{decodeParam(codigo)}</NotFoundValue>. Revisa que esté
          bien escrito, o búscalo en la lista de productos.
        </>
      }
      actions={
        <>
          <BackButton fallback="/catalogos/productos" />
          <Link href="/catalogos/productos" className={buttonVariants()}>
            Ver productos
          </Link>
        </>
      }
    />
  )
}

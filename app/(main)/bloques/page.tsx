import { Suspense } from "react"
import type { Metadata } from "next"
import Link from "next/link"
import {
  CircleAlertIcon,
  CircleCheckIcon,
  CopyIcon,
  DownloadIcon,
  InfoIcon,
  PencilIcon,
} from "lucide-react"

import { DescriptionItem, DescriptionList } from "@/components/description-list"
import { Image } from "@/components/image"
import { PageBreadcrumb } from "@/components/page-breadcrumb"
import { PageHeader } from "@/components/page-header"
import {
  Alert,
  AlertAction,
  AlertDescription,
  AlertTitle,
} from "@/components/ui/alert"
import {
  Avatar,
  AvatarFallback,
  AvatarGroup,
  AvatarGroupCount,
  AvatarImage,
} from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { getProducts } from "@/data/products"
import { navTrail } from "@/lib/nav"

import { SettingsDemo, ToggleGroupDemo } from "./controls-demo"
import { OrderForm } from "./order-form"
import landscape from "./paisaje.jpg"
import { PhotosForm } from "./photos-form"

export const metadata: Metadata = { title: "Bloques" }

// A gallery of the base components, with the variants a page usually needs.
// Everything here is placeholder content.

function Demo({
  title,
  description,
  className,
  children,
}: {
  title: string
  description: string
  className?: string
  children: React.ReactNode
}) {
  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">{children}</CardContent>
    </Card>
  )
}

function ProductDetails() {
  return (
    <DescriptionList>
      <DescriptionItem label="Código">
        <span className="font-mono">LAP-1005</span>
      </DescriptionItem>
      <DescriptionItem label="Descripción">
        Laptop Vértice 14&quot;, 16 GB, 512 GB SSD
      </DescriptionItem>
      <DescriptionItem label="Categoría">Laptops</DescriptionItem>
      <DescriptionItem label="Estado">
        <Badge variant="secondary">Activo</Badge>
      </DescriptionItem>
      <DescriptionItem label="Precio sin IVA">Q 6,499.00</DescriptionItem>
    </DescriptionList>
  )
}

export default function Page() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Bloques"
        description="Componentes base para páginas públicas y para pantallas de la aplicación. Esta página es su vitrina: cópialos de aquí."
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <Demo
          className="lg:col-span-2"
          title="Imagen"
          description="Marco con proporción fija, para que la página no salte al cargar. Desenfoque mientras carga (importación estática), pie de foto opcional e ícono neutro si la imagen no existe."
        >
          <Image
            src={landscape}
            alt="Ilustración de montañas junto a un lago al atardecer"
            placeholder="blur"
            caption="Proporción 16:9 con pie de foto."
          />
          <div className="grid grid-cols-3 gap-4">
            <Image
              src={landscape}
              alt=""
              ratio={1}
              sizes="(min-width: 80rem) 24rem, 33vw"
              caption="1:1, recortada"
            />
            <Image
              src={landscape}
              alt=""
              ratio={1}
              fit="contain"
              sizes="(min-width: 80rem) 24rem, 33vw"
              caption="1:1, completa"
            />
            <Image
              src="/imagenes/no-existe.jpg"
              alt="Imagen que no existe"
              ratio={1}
              sizes="(min-width: 80rem) 24rem, 33vw"
              caption="No se pudo cargar"
            />
          </div>
        </Demo>

        <Demo
          title="Alerta"
          description="Mensajes que se quedan en pantalla. Para avisos que desaparecen, usa un toast."
        >
          <Alert>
            <InfoIcon />
            <AlertTitle>Tu periodo de prueba termina en 3 días</AlertTitle>
            <AlertDescription>
              Elige un plan para no perder tus datos.
            </AlertDescription>
          </Alert>
          <Alert variant="success">
            <CircleCheckIcon />
            <AlertTitle>Importación completa</AlertTitle>
            <AlertDescription>Se agregaron 38 productos.</AlertDescription>
          </Alert>
          <Alert variant="destructive">
            <CircleAlertIcon />
            <AlertTitle>No se pudo conectar con el banco</AlertTitle>
            <AlertDescription>
              Los saldos pueden estar desactualizados.
            </AlertDescription>
            <AlertAction>
              <Button size="xs" variant="outline">
                Reintentar
              </Button>
            </AlertAction>
          </Alert>
        </Demo>

        <Demo
          title="Avatar"
          description="Foto de la persona, con sus iniciales si no hay foto o no carga."
        >
          <div className="flex flex-wrap items-center gap-4">
            <Avatar size="sm">
              <AvatarFallback>AL</AvatarFallback>
            </Avatar>
            <Avatar>
              <AvatarImage src={landscape.src} alt="Ana López" />
              <AvatarFallback>AL</AvatarFallback>
            </Avatar>
            <Avatar size="lg">
              <AvatarImage src="/imagenes/no-existe.jpg" alt="Marco Pérez" />
              <AvatarFallback>MP</AvatarFallback>
            </Avatar>
            <AvatarGroup>
              <Avatar>
                <AvatarFallback>AL</AvatarFallback>
              </Avatar>
              <Avatar>
                <AvatarFallback>MP</AvatarFallback>
              </Avatar>
              <Avatar>
                <AvatarFallback>JR</AvatarFallback>
              </Avatar>
              <AvatarGroupCount>+4</AvatarGroupCount>
            </AvatarGroup>
          </div>
        </Demo>

        <Demo
          title="Ruta de navegación"
          description="Para páginas de segundo nivel o más. Las etiquetas salen del menú (navTrail), así que coinciden con él."
        >
          <PageBreadcrumb
            items={[...navTrail("/catalogos/productos"), { label: "LAP-1005" }]}
          />
        </Demo>

        <Demo
          title="Tooltip"
          description="Nombra los botones que solo tienen ícono. No funciona en pantallas táctiles: el botón también lleva su texto para lectores de pantalla."
        >
          <div className="flex gap-2">
            {[
              { label: "Copiar", icon: CopyIcon },
              { label: "Descargar CSV", icon: DownloadIcon },
              { label: "Editar", icon: PencilIcon },
            ].map(({ label, icon: Icon }) => (
              <Tooltip key={label}>
                <TooltipTrigger
                  render={<Button variant="outline" size="icon" />}
                >
                  <Icon />
                  <span className="sr-only">{label}</span>
                </TooltipTrigger>
                <TooltipContent>{label}</TooltipContent>
              </Tooltip>
            ))}
          </div>
        </Demo>

        <Demo
          title="Diálogo"
          description="Para ver un detalle o capturar algo rápido sin salir de la página. Para confirmar una acción, usa AlertDialog."
        >
          <Dialog>
            <DialogTrigger
              render={<Button variant="outline" className="self-start" />}
            >
              Ver producto
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Detalle del producto</DialogTitle>
                <DialogDescription>
                  Datos de solo lectura, en una lista de descripción.
                </DialogDescription>
              </DialogHeader>
              <ProductDetails />
              <DialogFooter showCloseButton />
            </DialogContent>
          </Dialog>
        </Demo>

        <Demo
          title="Lista de descripción"
          description="Etiqueta y valor de solo lectura, con el mismo acomodo que FormRow: lado a lado en espacios anchos, apilados en angostos."
        >
          <ProductDetails />
        </Demo>

        <Demo
          title="Pestañas"
          description="Secciones de una misma ficha o de una página de configuración."
        >
          <Tabs defaultValue="general">
            <TabsList>
              <TabsTrigger value="general">General</TabsTrigger>
              <TabsTrigger value="precio">Precio</TabsTrigger>
              <TabsTrigger value="historial">Historial</TabsTrigger>
            </TabsList>
            <TabsContent value="general">
              <ProductDetails />
            </TabsContent>
            <TabsContent value="precio">
              <DescriptionList>
                <DescriptionItem label="Costo">Q 5,120.00</DescriptionItem>
                <DescriptionItem label="Regla">
                  Margen sobre precio
                </DescriptionItem>
                <DescriptionItem label="Tasa">21 %</DescriptionItem>
              </DescriptionList>
            </TabsContent>
            <TabsContent value="historial">
              <p className="text-muted-foreground">Sin cambios recientes.</p>
            </TabsContent>
          </Tabs>
          <Tabs defaultValue="dia">
            <TabsList variant="line">
              <TabsTrigger value="dia">Día</TabsTrigger>
              <TabsTrigger value="semana">Semana</TabsTrigger>
              <TabsTrigger value="mes">Mes</TabsTrigger>
            </TabsList>
          </Tabs>
        </Demo>
      </div>

      <h2 className="text-lg font-semibold tracking-tight">
        Controles de formulario
      </h2>
      <div className="grid gap-4 lg:grid-cols-2">
        <Demo
          className="lg:row-span-4"
          title="Selección en un formulario"
          description="Buscador de productos (Combobox), opciones con descripción (RadioGroup) y una casilla (Checkbox), validados en el navegador y en el servidor."
        >
          <Suspense fallback={<OrderFormSkeleton />}>
            <OrderDemo />
          </Suspense>
        </Demo>

        <Demo
          title="Subir archivos"
          description="Arrastra imágenes o elígelas (en el teléfono abre la cámara o la galería). Se validan en el navegador y en el servidor, que también revisa su contenido."
        >
          <PhotosForm />
        </Demo>

        <Demo
          title="Interruptor"
          description="Para preferencias que se aplican al instante, sin botón de guardar. Un sí/no que se guarda con el formulario es una casilla."
        >
          <SettingsDemo />
        </Demo>

        <Demo
          title="Grupo de botones"
          description="Cambiar de vista (una opción siempre activa) o elegir varias opciones cortas."
        >
          <ToggleGroupDemo />
        </Demo>

        <Demo
          title="Código de un solo uso"
          description="Para verificar el correo o el segundo factor. Acepta pegar el código y lo ofrece el teclado del teléfono."
        >
          <InputOTP maxLength={6} aria-label="Código de ejemplo">
            <InputOTPGroup>
              {Array.from({ length: 6 }, (_, index) => (
                <InputOTPSlot key={index} index={index} />
              ))}
            </InputOTPGroup>
          </InputOTP>
          <Link
            href="/verificar"
            className={buttonVariants({
              variant: "outline",
              className: "self-start",
            })}
          >
            Ver la página de verificación
          </Link>
        </Demo>
      </div>
    </div>
  )
}

// Active products only: anything that lets users pick a product offers
// active ones (see the project notes).
async function OrderDemo() {
  const products = await getProducts("active")
  return (
    <OrderForm
      products={products.map(({ code, description }) => ({
        code,
        description,
      }))}
    />
  )
}

function OrderFormSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      <Skeleton className="h-12" />
      <Skeleton className="h-32" />
      <Skeleton className="h-7 w-28" />
    </div>
  )
}

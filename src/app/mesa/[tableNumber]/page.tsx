import { redirect } from "next/navigation";

export default async function TablePage({ params }: { params: Promise<{ tableNumber: string }> }) {
  const { tableNumber } = await params;
  redirect(`/mesa-facil/mesa/${tableNumber}`);
}

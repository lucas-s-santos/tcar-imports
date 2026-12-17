import { cars } from "@/lib/cars";

// Crédito dos autores dos modelos 3D (exigido pela licença CC BY 4.0).
// Cada nome leva à página do modelo no Sketchfab.
type ModelCreditsProps = {
  className?: string;
};

export default function ModelCredits({ className = "" }: ModelCreditsProps) {
  const credited = cars.filter((car) => car.credit);

  return (
    <p className={`text-[10px] leading-relaxed text-white/35 ${className}`}>
      Modelos 3D (CC BY 4.0):{" "}
      {credited.map((car, index) => (
        <span key={car.id}>
          <a
            href={car.credit!.url}
            target="_blank"
            rel="noopener noreferrer"
            title={`"${car.credit!.title}" por ${car.credit!.author}`}
            className="pointer-events-auto underline-offset-2 hover:text-white/70 hover:underline"
          >
            {car.name} por {car.credit!.author}
          </a>
          {index < credited.length - 1 && " · "}
        </span>
      ))}
    </p>
  );
}

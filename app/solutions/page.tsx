import type {Metadata} from "next";
import SolutionFinder from "./solution-finder";
export const metadata:Metadata={title:"Trouver une solution"};
export default function Solutions(){return <><section className="page-hero"><div className="container"><div className="breadcrumb">DORÉXIAUNIVORA / Centre de solutions</div><h1>Du besoin à l’action, sans détour.</h1><p>Décrivez ce que vous voulez résoudre. Trouvez un parcours clair et ouvrez directement les outils pratiques disponibles.</p></div></section><section className="section"><SolutionFinder/></section></>}


import { Link } from "react-router-dom";
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
  navigationMenuTriggerStyle,
} from "@/components/ui/navigation-menu";
import React from "react";

const NavLinks = () => {
  const links = [
    { 
      name: "AmeUP", 
      subItems: [
        { name: "Sobre Nós", path: "/sobre-nos" },
        { name: "O Problema", path: "/problema-solucao" },
        { name: "Juntos Somos Melhores", path: "/juntos-somos-melhores" },
      ]
    },
    { name: "Como Funciona", path: "/como-funciona" },
    { name: "Conheça Nossos Parceiros", path: "/fornecedores" },
  ];

  return (
    <div className="hidden md:flex items-center gap-4">
      <NavigationMenu>
        <NavigationMenuList>
          {links.map((link) => 
            !link.subItems ? (
              <NavigationMenuItem key={link.name}>
                <NavigationMenuLink className={navigationMenuTriggerStyle()} asChild>
                  <Link to={link.path}>
                    {link.name}
                  </Link>
                </NavigationMenuLink>
              </NavigationMenuItem>
            ) : (
              <NavigationMenuItem key={link.name}>
                <NavigationMenuTrigger>{link.name}</NavigationMenuTrigger>
                <NavigationMenuContent>
                  <ul className="grid w-[200px] gap-2 p-2">
                    {link.subItems.map((subItem) => (
                      <li key={subItem.name}>
                        <NavigationMenuLink
                          className={`block select-none space-y-1 rounded-md p-3 leading-none no-underline outline-none transition-colors hover:bg-accent hover:text-accent-foreground focus:bg-accent focus:text-accent-foreground`}
                          asChild
                        >
                          <Link to={subItem.path}>
                            <div className="text-sm font-medium leading-none">{subItem.name}</div>
                          </Link>
                        </NavigationMenuLink>
                      </li>
                    ))}
                  </ul>
                </NavigationMenuContent>
              </NavigationMenuItem>
            )
          )}
        </NavigationMenuList>
      </NavigationMenu>
    </div>
  );
};

export default NavLinks;

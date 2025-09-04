
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Card, CardContent } from "@/components/ui/card";
import { Link } from "react-router-dom";
import { Calendar, User } from "lucide-react";

const BlogPage = () => {
  const posts = [
    {
      id: 1,
      title: "Como organizar uma festa infantil perfeita",
      excerpt: "Descubra dicas e truques para criar uma festa infantil memorável sem gastar muito.",
      image: "https://images.unsplash.com/photo-1542596594-649edbc13630?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80",
      author: "Maria Silva",
      date: "15 Mai 2023",
      category: "Festa Infantil"
    },
    {
      id: 2,
      title: "Tendências de decoração para casamentos em 2023",
      excerpt: "As principais tendências de decoração que estão fazendo sucesso nos casamentos deste ano.",
      image: "https://images.unsplash.com/photo-1500673922987-e212871fec22?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80",
      author: "João Santos",
      date: "03 Jun 2023",
      category: "Casamentos"
    },
    {
      id: 3,
      title: "Guia completo para festas de aniversário adulto",
      excerpt: "Tudo o que você precisa saber para organizar uma festa de aniversário memorável para adultos.",
      image: "https://images.unsplash.com/photo-1721322800607-8c38375eef04?fit=crop&w=800&q=80",
      author: "Ana Oliveira",
      date: "22 Jul 2023",
      category: "Aniversários"
    },
  ];

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      
      <main className="flex-grow pt-12 pb-24 bg-gray-50">
        <div className="container-custom">
          <div className="max-w-3xl mx-auto text-center mb-16">
            <h1 className="heading-1 mb-4">Blog AmeUp</h1>
            <p className="text-lg text-muted-foreground">
              Dicas, tendências e inspirações para organizar eventos incríveis
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {posts.map(post => (
              <Card key={post.id} className="overflow-hidden hover:shadow-lg transition-all duration-300 rounded-xl border-none">
                <div className="aspect-video relative">
                  <img 
                    src={post.image} 
                    alt={post.title}
                    className="object-cover w-full h-full"
                  />
                  <span className="absolute top-4 left-4 bg-primary/90 text-white text-xs font-medium py-1 px-2 rounded-full">
                    {post.category}
                  </span>
                </div>
                <CardContent className="p-6">
                  <h3 className="text-xl font-semibold mb-3 hover:text-primary transition-colors">
                    <Link to={`/blog/${post.id}`}>
                      {post.title}
                    </Link>
                  </h3>
                  <p className="text-muted-foreground mb-4">{post.excerpt}</p>
                  <div className="flex items-center justify-between text-sm text-muted-foreground">
                    <div className="flex items-center">
                      <User className="h-4 w-4 mr-1" />
                      {post.author}
                    </div>
                    <div className="flex items-center">
                      <Calendar className="h-4 w-4 mr-1" />
                      {post.date}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
          
          <div className="text-center mt-12">
            <Link to="/blog/mais">
              <button className="text-primary font-medium hover:text-primary/80 transition-colors">
                Ver mais artigos
              </button>
            </Link>
          </div>
        </div>
      </main>
      
      <Footer />
    </div>
  );
};

export default BlogPage;

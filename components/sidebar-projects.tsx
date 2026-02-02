"use client";

import { ChevronDown, Folder, FolderPlus, Pencil, Trash } from "lucide-react";
import { useRouter } from "next/navigation";
import type { User } from "next-auth";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import useSWR from "swr";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuAction,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import type { Project } from "@/lib/db/schema";
import { clearProjectIdCookie, setProjectIdCookie } from "@/lib/project-cookie";
import { fetcher } from "@/lib/utils";

export function SidebarProjects({
  user,
  selectedProjectId,
  setSelectedProjectId,
}: {
  user: User | undefined;
  selectedProjectId: string | null;
  setSelectedProjectId: (projectId: string | null) => void;
}) {
  const router = useRouter();
  const { setOpenMobile } = useSidebar();

  const { data: projects, mutate } = useSWR<Project[]>(
    user ? "/api/projects" : null,
    fetcher
  );

  const [isOpen, setIsOpen] = useState(true);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [newProjectName, setNewProjectName] = useState("");

  const [renameProjectId, setRenameProjectId] = useState<string | null>(null);
  const [renameProjectName, setRenameProjectName] = useState("");

  const [deleteProjectId, setDeleteProjectId] = useState<string | null>(null);

  const selectedProject = useMemo(() => {
    if (!projects?.length || !selectedProjectId) {
      return null;
    }
    return projects.find((p) => p.id === selectedProjectId) ?? null;
  }, [projects, selectedProjectId]);

  useEffect(() => {
    if (!projects?.length) {
      return;
    }
    if (selectedProjectId) {
      return;
    }

    const firstProject = projects[0];
    if (!firstProject) {
      return;
    }

    setProjectIdCookie(firstProject.id);
    setSelectedProjectId(firstProject.id);
  }, [projects, selectedProjectId, setSelectedProjectId]);

  const handleSelectProject = (projectId: string) => {
    setProjectIdCookie(projectId);
    setSelectedProjectId(projectId);
    setOpenMobile(false);
  };

  const handleCreateProject = () => {
    const name = newProjectName.trim();
    if (!name) {
      toast.error("Project name is required.");
      return;
    }

    const createPromise = fetch("/api/projects", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ name }),
    });

    toast.promise(createPromise, {
      loading: "Creating project...",
      success: async () => {
        const response = await createPromise;
        const created = (await response.json()) as Project;
        await mutate();
        setShowCreateDialog(false);
        setNewProjectName("");
        handleSelectProject(created.id);
        router.push("/");
        router.refresh();
        return "Project created";
      },
      error: "Failed to create project",
    });
  };

  const handleRenameProject = () => {
    if (!renameProjectId) {
      return;
    }

    const name = renameProjectName.trim();
    if (!name) {
      toast.error("Project name is required.");
      return;
    }

    const renamePromise = fetch(`/api/projects/${renameProjectId}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ name }),
    });

    toast.promise(renamePromise, {
      loading: "Renaming project...",
      success: async () => {
        await renamePromise;
        await mutate();
        setRenameProjectId(null);
        setRenameProjectName("");
        return "Project renamed";
      },
      error: "Failed to rename project",
    });
  };

  const handleDeleteProject = () => {
    if (!deleteProjectId) {
      return;
    }

    const deletePromise = fetch(`/api/projects/${deleteProjectId}`, {
      method: "DELETE",
    });

    toast.promise(deletePromise, {
      loading: "Deleting project...",
      success: async () => {
        await deletePromise;
        setDeleteProjectId(null);
        const refreshed = await mutate();

        if (selectedProjectId === deleteProjectId) {
          const nextProjectId = refreshed?.[0]?.id ?? null;
          if (nextProjectId) {
            handleSelectProject(nextProjectId);
          } else {
            clearProjectIdCookie();
            setSelectedProjectId(null);
          }
          router.push("/");
          router.refresh();
        }

        return "Project deleted";
      },
      error: "Failed to delete project",
    });
  };

  if (!user) {
    return null;
  }

  return (
    <>
      <SidebarGroup>
        <div className="flex items-center justify-between px-2 py-1">
          <button
            className="flex items-center gap-1 text-sidebar-foreground/50 text-xs"
            onClick={() => setIsOpen((o) => !o)}
            type="button"
          >
            <span>Projects</span>
            <ChevronDown
              className={
                isOpen
                  ? "transition-transform"
                  : "-rotate-90 transition-transform"
              }
              size={14}
            />
          </button>
        </div>

        {isOpen && (
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton
                  onClick={() => {
                    setNewProjectName("");
                    setShowCreateDialog(true);
                  }}
                >
                  <FolderPlus size={16} />
                  <span>New project</span>
                </SidebarMenuButton>
              </SidebarMenuItem>

              {projects?.map((p) => {
                const isActive = p.id === selectedProjectId;

                return (
                  <SidebarMenuItem key={p.id}>
                    <SidebarMenuButton
                      isActive={isActive}
                      onClick={() => handleSelectProject(p.id)}
                    >
                      <Folder size={16} />
                      <span className="truncate">{p.name}</span>
                    </SidebarMenuButton>

                    <DropdownMenu modal={true}>
                      <DropdownMenuTrigger asChild>
                        <SidebarMenuAction
                          className="mr-0.5 data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
                          showOnHover={!isActive}
                        >
                          <span className="sr-only">More</span>
                          <span aria-hidden="true">⋯</span>
                        </SidebarMenuAction>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" side="bottom">
                        <DropdownMenuItem
                          className="cursor-pointer"
                          onSelect={() => {
                            setRenameProjectId(p.id);
                            setRenameProjectName(p.name);
                          }}
                        >
                          <Pencil size={14} />
                          <span>Rename</span>
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          className="cursor-pointer text-destructive focus:bg-destructive/15 focus:text-destructive dark:text-red-500"
                          onSelect={() => setDeleteProjectId(p.id)}
                        >
                          <Trash size={14} />
                          <span>Delete</span>
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        )}
      </SidebarGroup>

      <Dialog onOpenChange={setShowCreateDialog} open={showCreateDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>New project</DialogTitle>
            <DialogDescription>
              Create a new project to organize chats and artifacts.
            </DialogDescription>
          </DialogHeader>
          <Input
            autoFocus
            onChange={(e) => setNewProjectName(e.target.value)}
            placeholder="Project name"
            value={newProjectName}
          />
          <DialogFooter>
            <Button
              onClick={() => setShowCreateDialog(false)}
              type="button"
              variant="ghost"
            >
              Cancel
            </Button>
            <Button onClick={handleCreateProject} type="button">
              Create
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        onOpenChange={(open) => {
          if (!open) {
            setRenameProjectId(null);
            setRenameProjectName("");
          }
        }}
        open={Boolean(renameProjectId)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Rename project</DialogTitle>
            <DialogDescription>
              Update the project name. This does not change chat content.
            </DialogDescription>
          </DialogHeader>
          <Input
            autoFocus
            onChange={(e) => setRenameProjectName(e.target.value)}
            placeholder="Project name"
            value={renameProjectName}
          />
          <DialogFooter>
            <Button
              onClick={() => {
                setRenameProjectId(null);
                setRenameProjectName("");
              }}
              type="button"
              variant="ghost"
            >
              Cancel
            </Button>
            <Button onClick={handleRenameProject} type="button">
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog
        onOpenChange={(open) => {
          if (!open) {
            setDeleteProjectId(null);
          }
        }}
        open={Boolean(deleteProjectId)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete project?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete the project and all chats and
              artifacts within it.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteProject}>
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {selectedProject ? (
        <div className="px-2 pb-2 text-sidebar-foreground/50 text-xs">
          Chats in “{selectedProject.name}”
        </div>
      ) : null}
    </>
  );
}

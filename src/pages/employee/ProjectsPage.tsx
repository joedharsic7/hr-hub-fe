import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, FolderKanban, User } from 'lucide-react';
import { projectService } from '@/services/projectService';
import { useToast } from '@/context/ToastContext';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState, Spinner } from '@/components/ui/Feedback';
import { extractApiError } from '@/utils/format';
import type { ProjectItem } from '@/types';

export const ProjectsPage: React.FC = () => {
  const { showToast } = useToast();
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [loading, setLoading] = useState(true);

  const loadProjects = useCallback(async () => {
    setLoading(true);
    try {
      const res = await projectService.getMyProjects();
      setProjects(res);
    } catch (err) {
      showToast(extractApiError(err, 'Failed to load your projects.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  if (loading) return <Spinner label="Loading your projects..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-brand-900">My Projects</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Projects you are assigned to across the organization.
          </p>
        </div>
        <Link to="/timesheets">
          <Button variant="accent" icon={<ArrowRight className="w-4 h-4" />}>
            Go to Timesheets
          </Button>
        </Link>
      </div>

      {projects.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title="No projects assigned"
          description="Ask your organization administrator to assign you to a project."
        />
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {projects.map((project) => (
            <Card key={project.id} className="flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="w-10 h-10 rounded-xl bg-brand-800 text-white flex items-center justify-center shrink-0">
                    <FolderKanban className="w-5 h-5" />
                  </div>
                  <Badge variant={project.role === 'owner' ? 'accent' : 'neutral'}>
                    {project.role || 'collaborator'}
                  </Badge>
                </div>
                <h3 className="mt-4 text-base font-bold text-brand-900">{project.name}</h3>
                <p className="mt-1 text-xs text-slate-600 line-clamp-3">
                  {project.description || 'No description provided.'}
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                  <User className="w-3.5 h-3.5 text-accent-600" />
                  {project.owner_name || 'Project Owner'}
                </span>
                <Link
                  to={`/timesheets?projectId=${project.id}`}
                  className="text-xs font-semibold text-accent-700 hover:text-accent-800"
                >
                  Timesheets →
                </Link>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};
